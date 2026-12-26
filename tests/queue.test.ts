import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { JOB_TTL_MS } from '@/lib/sign';
import {
  K,
  computeDeadline,
  enqueue,
  getEntry,
  getStatus,
  isRequestId,
  londonDate,
  mark,
  newRequestId,
  removeEntry,
  detachEntry,
  unmarkedCount,
} from '@/lib/queue';
import { REDIS_CLIENT_OPTIONS, getRedis } from '@/lib/redis';
import { resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

const sig = () => AbortSignal.timeout(2000);
const MIN = 60_000;

describe('queue pure helpers', () => {
  it('requestIds are 22-char base64url, 128-bit random', () => {
    const ids = new Set(Array.from({ length: 200 }, newRequestId));
    expect(ids.size).toBe(200);
    for (const id of ids) expect(isRequestId(id)).toBe(true);
    expect(isRequestId('short')).toBe(false);
    expect(isRequestId('AAAAAAAAAAAAAAAAAAAAA/')).toBe(false);
    expect(isRequestId('AAAAAAAAAAAAAAAAAAAAAAA')).toBe(false);
    expect(isRequestId(undefined)).toBe(false);
  });

  it('deadline = base + perAhead x (pos - 1); no queue -> base; over max -> null', () => {
    const t = 1_000_000;
    expect(computeDeadline(t, null)).toBe(t + 120_000);
    expect(computeDeadline(t, 1)).toBe(t + 120_000);
    expect(computeDeadline(t, 2)).toBe(t + 300_000);
    expect(computeDeadline(t, 5)).toBe(t + 840_000);
    expect(computeDeadline(t, 6)).toBeNull(); // 1020 s > 900 s
  });

  it('Upstash client is built with retries off', () => {
    expect(REDIS_CLIENT_OPTIONS.retry).toEqual({ retries: 0 });
    resetEnv();
    expect(getRedis(sig())).toBeNull();
    process.env.KV_REST_API_URL = 'http://kv.test';
    process.env.KV_REST_API_TOKEN = 't';
    expect(getRedis(sig())).not.toBeNull(); // Marketplace KV_* names accepted
    resetEnv();
  });
});

describe.skipIf(!hasRedisServer())('queue Lua scripts (real Redis)', () => {
  let s: RedisStack;
  beforeAll(async () => {
    s = await testRedis();
  });
  afterAll(async () => s?.stop());
  beforeEach(async () => {
    resetEnv();
    useRedisEnv(s);
    await s.flush();
  });

  it('FIFO positions by INCR sequence; position = ahead + 1', async () => {
    const now = Date.now();
    const ids = [newRequestId(), newRequestId(), newRequestId()];
    const r = [];
    for (const id of ids) r.push(await enqueue(id, '•••111', now, sig())); // same ms: no ties
    expect(r.map((x) => x.position)).toEqual([1, 2, 3]);
    expect(r.map((x) => x.deadline)).toEqual([now + 120_000, now + 300_000, now + 480_000]);
    expect((await getStatus(ids[2], now, sig())).position).toBe(3);
  });

  it('positions advance after mark-called and customer self-removal; deadlines never shortened', async () => {
    const now = Date.now();
    const [a, b, c] = [newRequestId(), newRequestId(), newRequestId()];
    await enqueue(a, '•••111', now, sig());
    const eb = await enqueue(b, '•••222', now, sig());
    await enqueue(c, '•••333', now, sig());
    await mark(a, 'called', 'dispatcher', now, sig());
    expect(await getStatus(a, now, sig())).toEqual({ status: 'called', position: null });
    expect((await getStatus(b, now, sig())).position).toBe(1);
    expect((await getStatus(c, now, sig())).position).toBe(2);
    await mark(b, 'cancelled', 'customer', now, sig());
    expect((await getStatus(c, now, sig())).position).toBe(1);
    expect(await s.cmd('HGET', K.req(b), 'deadline')).toBe(String(eb.deadline));
  });

  it('mark is idempotent and keeps the first status/time', async () => {
    const id = newRequestId();
    await enqueue(id, '•••412', 1000, sig());
    const first = await mark(id, 'called', 'dispatcher', 2000, sig());
    expect(first).toMatchObject({ status: 'called', changed: true, markedAt: 2000, by: 'dispatcher' });
    const again = await mark(id, 'called', 'dispatcher', 9000, sig());
    expect(again).toMatchObject({ status: 'called', changed: false, markedAt: 2000 });
    const cancelLater = await mark(id, 'cancelled', 'customer', 9000, sig());
    expect(cancelLater).toMatchObject({ status: 'called', changed: false });
  });

  it('prune removes entries older than staleAfterMin and counts only still-open ones', async () => {
    const now = Date.now();
    const old1 = newRequestId();
    const old2 = newRequestId();
    const fresh = newRequestId();
    await enqueue(old1, '•••111', now - 25 * MIN, sig());
    await enqueue(old2, '•••222', now - 25 * MIN, sig());
    await mark(old2, 'called', 'dispatcher', now - 24 * MIN, sig());
    await enqueue(fresh, '•••333', now, sig());
    const st = await getStatus(fresh, now, sig());
    expect(st.position).toBe(1);
    // pruned-but-open: hash survives (TTL 60 > 20), status open, no position
    expect(await getStatus(old1, now, sig())).toEqual({ status: 'open', position: null });
    expect(await unmarkedCount(londonDate(now), sig())).toBe(1);
    expect(Number(await s.cmd('ZCARD', K.age))).toBe(1);
  });

  it('missing hash -> expired', async () => {
    expect(await getStatus(newRequestId(), Date.now(), sig())).toEqual({ status: 'expired', position: null });
    expect((await getEntry(newRequestId(), sig())).status).toBe('expired');
    expect((await mark(newRequestId(), 'called', 'dispatcher', 1, sig())).status).toBe('expired');
  });

  it('hash stores only the masked last 3 digits; kept for the job life (12 months)', async () => {
    const id = newRequestId();
    await enqueue(id, '•••412', Date.now(), sig());
    const h = (await s.cmd('HGETALL', K.req(id))) as string[];
    const obj = Object.fromEntries(h.reduce<string[][]>((a, v, i) => (i % 2 ? a : [...a, [v, h[i + 1]]]), []));
    expect(Object.keys(obj).sort()).toEqual(['createdAt', 'deadline', 'masked', 'position0', 'status']);
    expect(obj.masked).toBe('•••412');
    const ttl = Number(await s.cmd('TTL', K.req(id)));
    expect(ttl).toBeGreaterThan(JOB_TTL_MS / 1000 - 5);
    expect(ttl).toBeLessThanOrEqual(JOB_TTL_MS / 1000);
  });

  it('after the customer wait (60 min): expired to the customer, a late Call now tap is ignored, still open to the dispatcher', async () => {
    const now = Date.now();
    const id = newRequestId();
    await enqueue(id, '•••412', now - 5 * 60 * MIN, sig(), '447123456412');
    expect(await getStatus(id, now, sig())).toEqual({ status: 'expired', position: null });
    expect(await mark(id, 'cancelled', 'customer', now, sig(), true)).toMatchObject({ status: 'expired', changed: false });
    expect(await s.cmd('HGET', K.req(id), 'tel')).toBe('447123456412');
    expect((await getEntry(id, sig())).status).toBe('open');
    expect(await mark(id, 'called', 'dispatcher', now, sig())).toMatchObject({ status: 'called', changed: true });
    // An explicit cancel is honoured at any age, and drops the number.
    const late = newRequestId();
    await enqueue(late, '•••413', now - 5 * 60 * MIN, sig(), '447123456413');
    expect(await mark(late, 'cancelled', 'customer', now, sig())).toMatchObject({ status: 'cancelled', changed: true });
    expect(await s.cmd('HGET', K.req(late), 'tel')).toBeNull();
  });

  it('position beyond maxCountdownSec -> deadline null', async () => {
    const now = Date.now();
    let last;
    for (let i = 0; i < 6; i++) last = await enqueue(newRequestId(), '•••000', now, sig());
    expect(last).toEqual({ position: 6, deadline: null });
  });

  it('detachEntry leaves the live queue but keeps the record (open, normal TTL); never pruned as unmarked', async () => {
    const now = Date.now();
    const a = newRequestId();
    const b = newRequestId();
    const c = newRequestId();
    await enqueue(a, '•••111', now, sig());
    await enqueue(b, '•••222', now, sig());
    await enqueue(c, '•••333', now, sig());
    await detachEntry(b, sig());
    expect(await getStatus(b, now, sig())).toEqual({ status: 'open', position: null });
    expect((await getStatus(c, now, sig())).position).toBe(2); // b no longer counted ahead
    expect(Number(await s.cmd('ZCARD', K.open))).toBe(2);
    expect(Number(await s.cmd('ZSCORE', K.age, b))).toBe(0); // nil -> not in q:age
    expect(await s.cmd('HGET', K.req(b), 'status')).toBe('open');
    expect(Number(await s.cmd('TTL', K.req(b)))).toBeGreaterThan(JOB_TTL_MS / 1000 - 5);
    expect((await getEntry(b, sig())).masked).toBe('•••222');
    // the dispatcher can still mark it
    expect(await mark(b, 'called', 'dispatcher', now, sig())).toMatchObject({ status: 'called', changed: true });
    // 25 min later the prune counts only a and c as unmarked, not the detached b
    const later = now + 25 * MIN;
    await getStatus(newRequestId(), later, sig());
    expect(await unmarkedCount(londonDate(later), sig())).toBe(2);
  });

  it('removeEntry deletes the entry entirely', async () => {
    const id = newRequestId();
    await enqueue(id, '•••000', Date.now(), sig());
    await removeEntry(id, sig());
    expect(Number(await s.cmd('EXISTS', K.req(id)))).toBe(0);
    expect(Number(await s.cmd('ZCARD', K.open))).toBe(0);
  });

  it('enqueue and poll are one HTTP call (one script) each', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    try {
      const id = newRequestId();
      await enqueue(id, '•••000', Date.now(), sig());
      expect(spy).toHaveBeenCalledTimes(1);
      await getStatus(id, Date.now(), sig());
      expect(spy).toHaveBeenCalledTimes(2);
      const bodies = spy.mock.calls.map((c) => String(JSON.parse(String((c[1] as RequestInit).body))[0]).toLowerCase());
      expect(bodies).toEqual(["eval", "eval"]);
    } finally {
      spy.mockRestore();
    }
  });

  it('a slow Redis is cut off by the signal (throws TimeoutError quickly, never hangs)', async () => {
    s.setDelay(3000);
    try {
      const t0 = Date.now();
      await expect(enqueue(newRequestId(), '•••000', Date.now(), AbortSignal.timeout(200))).rejects.toThrow();
      expect(Date.now() - t0).toBeLessThan(1000);
    } finally {
      s.setDelay(0);
    }
  });
});
