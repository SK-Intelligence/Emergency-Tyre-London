import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CallbackResponse } from '@/lib/callback-contract';
import { createDeadline } from '@/lib/deadline';
import { PENDING, claim, complete, release, resetMemoryIdempotency } from '@/lib/idempotency';
import { resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

const body = (id: string): CallbackResponse => ({
  ok: true,
  requestId: id,
  mode: 'paged',
  deadline: 1,
  serverNow: 1,
  queue: null,
});
const KEY = '7d9a6a3e-6b1f-4bb0-9a7e-1d4f0a8a9c11';

function shared(label: string, getStack: () => RedisStack | null) {
  it(`[${label}] first caller owns; same key after completion replays the stored body`, async () => {
    const c1 = await claim(KEY, createDeadline(7000));
    expect(c1.kind).toBe('owner');
    if (c1.kind !== 'owner') return;
    await complete(KEY, c1.backend, body('one'), createDeadline(7000));
    const c2 = await claim(KEY, createDeadline(7000));
    expect(c2).toMatchObject({ kind: 'replay', body: { requestId: 'one' } });
  });

  it(`[${label}] concurrent duplicate waits on the pending marker and replays the owner's result`, async () => {
    const c1 = await claim(KEY, createDeadline(7000));
    if (c1.kind !== 'owner') throw new Error('expected owner');
    const p2 = claim(KEY, createDeadline(7000));
    await new Promise((r) => setTimeout(r, 400));
    await complete(KEY, c1.backend, body('first'), createDeadline(7000));
    expect(await p2).toMatchObject({ kind: 'replay', waited: true, body: { requestId: 'first' } });
  });

  it(`[${label}] release (502) lets a waiting duplicate re-claim and become owner`, async () => {
    const c1 = await claim(KEY, createDeadline(7000));
    if (c1.kind !== 'owner') throw new Error('expected owner');
    const p2 = claim(KEY, createDeadline(7000));
    await new Promise((r) => setTimeout(r, 300));
    await release(KEY, c1.backend);
    expect(await p2).toMatchObject({ kind: 'owner', reclaimed: true });
  });

  it(`[${label}] after release a same-key retry is a new owner (re-attempts delivery)`, async () => {
    const c1 = await claim(KEY, createDeadline(7000));
    if (c1.kind !== 'owner') throw new Error('expected owner');
    await release(KEY, c1.backend);
    expect((await claim(KEY, createDeadline(7000))).kind).toBe('owner');
    void getStack;
  });

  it(`[${label}] still pending at the request deadline -> conflict (409 retryable)`, async () => {
    const c1 = await claim(KEY, createDeadline(7000));
    expect(c1.kind).toBe('owner');
    const t0 = Date.now();
    const c2 = await claim(KEY, createDeadline(900));
    expect(c2.kind).toBe('conflict');
    // Deadline + 2 s of scheduler slack (busy CI runners); the conflict itself proves the cut-off.
    expect(Date.now() - t0).toBeLessThan(2900);
  });
}

describe('idempotency — memory backend', () => {
  beforeEach(() => {
    resetEnv();
    resetMemoryIdempotency();
  });
  shared('memory', () => null);
});

describe.skipIf(!hasRedisServer())('idempotency — Redis backend', () => {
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
  shared('redis', () => s);

  it('SET NX pending marker with 15 s TTL; result cached 10 min only on complete', async () => {
    const c = await claim(KEY, createDeadline(7000));
    expect(c.kind).toBe('owner');
    expect(await s.cmd('GET', `q:idem:${KEY}`)).toBe(PENDING);
    const ttl = Number(await s.cmd('TTL', `q:idem:${KEY}`));
    expect(ttl).toBeGreaterThan(10);
    expect(ttl).toBeLessThanOrEqual(15);
    if (c.kind === 'owner') await complete(KEY, c.backend, body('x'), createDeadline(7000));
    expect(Number(await s.cmd('TTL', `q:idem:${KEY}`))).toBeGreaterThan(590);
  });

  it('pending marker expired (crashed owner) -> null GET -> re-claim', async () => {
    await s.cmd('SET', `q:idem:${KEY}`, PENDING, 'PX', '300');
    const c = await claim(KEY, createDeadline(7000));
    expect(c).toMatchObject({ kind: 'owner', reclaimed: true });
  });

  it('SET NX timeout fails open with idem_unavailable', async () => {
    const spy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    s.setDelay(3000);
    try {
      const c = await claim(KEY, createDeadline(7000));
      expect(c).toMatchObject({ kind: 'owner', backend: 'none' });
      expect(spy.mock.calls.some((x) => String(x[0]).includes('"idem_unavailable"'))).toBe(true);
    } finally {
      s.setDelay(0);
      spy.mockRestore();
    }
  });
});
