import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as actionRoute from '@/app/api/queue/[requestId]/[action]/route';
import * as pollRoute from '@/app/api/queue/[requestId]/route';
import * as selfRoute from '@/app/api/queue/[requestId]/self/route';
import { jobKey } from '@/lib/job-counts';
import { K, enqueue, mark, newRequestId } from '@/lib/queue';
import { EVENT_TTL_SEC, utcDay } from '@/lib/events';
import { resetMemoryLimiter } from '@/lib/ratelimit';
import { sign } from '@/lib/sign';
import { TEST_SECRET, resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

const ORIGIN = 'http://localhost:3000';
const hdrs = (extra: Record<string, string> = {}) => ({ origin: ORIGIN, host: 'localhost:3000', ...extra });

const poll = (id: string) =>
  pollRoute.GET(new Request(`${ORIGIN}/api/queue/${id}`, { headers: hdrs() }), { params: Promise.resolve({ requestId: id }) });

const selfPost = (id: string, body: string, type = 'application/json') =>
  selfRoute.POST(
    new Request(`${ORIGIN}/api/queue/${id}/self`, { method: 'POST', headers: hdrs({ 'content-type': type }), body }),
    { params: Promise.resolve({ requestId: id }) },
  );

const actionGet = (id: string, action: string, sig: string | null) =>
  actionRoute.GET(new Request(`${ORIGIN}/api/queue/${id}/${action}${sig === null ? '' : `?sig=${encodeURIComponent(sig)}`}`, { headers: hdrs() }), {
    params: Promise.resolve({ requestId: id, action }),
  });

const actionPost = (id: string, action: string, sig: string, form = true) =>
  actionRoute.POST(
    new Request(`${ORIGIN}/api/queue/${id}/${action}`, {
      method: 'POST',
      headers: hdrs({ 'content-type': form ? 'application/x-www-form-urlencoded' : 'application/json' }),
      body: form ? new URLSearchParams({ sig }).toString() : JSON.stringify({ sig }),
    }),
    { params: Promise.resolve({ requestId: id, action }) },
  );

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  resetMemoryLimiter();
});
afterEach(() => vi.restoreAllMocks());

describe('queue routes — config & guards (no Redis)', () => {
  beforeEach(() => resetEnv({ QUEUE_SIGNING_SECRET: TEST_SECRET }));

  it('all queue routes are force-dynamic nodejs in lhr1', () => {
    for (const r of [pollRoute, selfRoute, actionRoute]) {
      expect(r.dynamic).toBe('force-dynamic');
      expect(r.runtime).toBe('nodejs');
      expect(r.preferredRegion).toBe('lhr1');
    }
  });

  it('bad id format -> 400 with no Redis call', async () => {
    resetEnv({ UPSTASH_REDIS_REST_URL: 'http://127.0.0.1:1', UPSTASH_REDIS_REST_TOKEN: 't' });
    const spy = vi.spyOn(globalThis, 'fetch');
    for (const id of ['short', '../../etc/passwd', 'AAAAAAAAAAAAAAAAAAAAA*', 'q:req:AAAAAAAAAAAAAAAA']) {
      const r = await poll(id);
      expect(r.status).toBe(400);
    }
    expect(spy).not.toHaveBeenCalled();
  });

  it('no Redis -> 503 (client keeps last state)', async () => {
    const r = await poll(newRequestId());
    expect(r.status).toBe(503);
    expect(r.headers.get('cache-control')).toContain('no-store');
  });

  it('signed GET: bad / missing / wrong-action sig -> 403; valid -> 303 to the confirm page with no-referrer', async () => {
    const id = newRequestId();
    expect((await actionGet(id, 'called', 'nope')).status).toBe(403);
    expect((await actionGet(id, 'called', null)).status).toBe(403);
    expect((await actionGet(id, 'called', sign('cancel', id))).status).toBe(403);
    const r = await actionGet(id, 'called', sign('called', id));
    expect(r.status).toBe(303);
    expect(r.headers.get('location')).toBe(`/q/${id}/called?sig=${encodeURIComponent(sign('called', id)!)}`);
    expect(r.headers.get('referrer-policy')).toBe('no-referrer');
    expect((await actionGet(id, 'delete', sign('called', id))).status).toBe(404);
  });

  it('signed POST with a bad sig -> 403', async () => {
    const id = newRequestId();
    expect((await actionPost(id, 'called', 'bad')).status).toBe(403);
    expect((await actionPost(id, 'cancel', sign('called', id)!)).status).toBe(403);
  });

  it('self-removal: foreign origin 403', async () => {
    const id = newRequestId();
    const r = await selfRoute.POST(
      new Request(`${ORIGIN}/api/queue/${id}/self`, {
        method: 'POST',
        headers: { origin: 'https://evil.test', host: 'localhost:3000' },
        body: '{"reason":"cancel"}',
      }),
      { params: Promise.resolve({ requestId: id }) },
    );
    expect(r.status).toBe(403);
  });

  it('/q/* gets Referrer-Policy: no-referrer from next.config and the page meta', () => {
    expect(readFileSync('next.config.ts', 'utf8')).toMatch(/source: '\/q\/:path\*'[^\n]*no-referrer/);
    expect(readFileSync('app/q/[id]/[action]/page.tsx', 'utf8')).toMatch(/referrer: 'no-referrer'/);
  });
});

describe.skipIf(!hasRedisServer())('queue routes — real Redis', () => {
  let s: RedisStack;
  beforeAll(async () => {
    s = await testRedis();
  });
  afterAll(async () => s?.stop());
  beforeEach(async () => {
    resetEnv({ QUEUE_SIGNING_SECRET: TEST_SECRET });
    useRedisEnv(s);
    await s.flush();
  });

  it('unknown id -> expired; response keys are exactly {status, position, serverNow}', async () => {
    const r = await poll(newRequestId());
    expect(r.status).toBe(200);
    const b = await r.json();
    expect(Object.keys(b).sort()).toEqual(['position', 'serverNow', 'status']);
    expect(b).toMatchObject({ status: 'expired', position: null });
  });

  it('open request: own position only, no other customers data', async () => {
    const a = newRequestId();
    const b = newRequestId();
    await enqueue(a, '•••111', Date.now(), AbortSignal.timeout(2000));
    await enqueue(b, '•••222', Date.now(), AbortSignal.timeout(2000));
    const res = await poll(b);
    const text = await res.clone().text();
    expect(await res.json()).toMatchObject({ status: 'open', position: 2 });
    expect(text).not.toContain('111');
    expect(text).not.toContain(a);
  });

  it('GET on an action link never mutates; POST marks called; repeat is idempotent', async () => {
    const id = newRequestId();
    await enqueue(id, '•••412', Date.now(), AbortSignal.timeout(2000));
    const sig = sign('called', id)!;
    await actionGet(id, 'called', sig);
    await actionGet(id, 'called', sig);
    expect(await s.cmd('HGET', K.req(id), 'status')).toBe('open');

    const r1 = await actionPost(id, 'called', sig, false);
    expect(await r1.json()).toMatchObject({ ok: true, status: 'called', changed: true });
    const r2 = await actionPost(id, 'called', sig, false);
    expect(await r2.json()).toMatchObject({ ok: true, status: 'called', changed: false });
    expect(await (await poll(id)).json()).toMatchObject({ status: 'called', position: null });

    const form = await actionPost(id, 'called', sig, true);
    expect(form.status).toBe(303);
    expect(form.headers.get('location')).toBe(`/q/${id}/called?sig=${encodeURIComponent(sig)}`);
  });

  it('counts each job step once, only on a real tap, and never fails the button', async () => {
    const [a, b] = [newRequestId(), newRequestId()];
    await enqueue(a, '•••111', Date.now(), AbortSignal.timeout(2000));
    await enqueue(b, '•••222', Date.now(), AbortSignal.timeout(2000));
    const count = async (k: 'called' | 'cancelled') => Number(await s.cmd('GET', jobKey(utcDay(), k)));
    await actionGet(a, 'called', sign('called', a)!); // an email scanner opening the link
    expect(await count('called')).toBe(0);
    await actionPost(a, 'called', sign('called', a)!);
    await actionPost(a, 'called', sign('called', a)!);
    await actionPost(b, 'cancel', sign('cancel', b)!);
    expect(await count('called')).toBe(1);
    expect(await count('cancelled')).toBe(1);
    expect(Number(await s.cmd('TTL', jobKey(utcDay(), 'called')))).toBeGreaterThan(EVENT_TTL_SEC - 60);

    const c = newRequestId();
    await enqueue(c, '•••333', Date.now(), AbortSignal.timeout(2000));
    await s.cmd('SET', jobKey(utcDay(), 'called'), 'broken'); // INCR now errors
    expect((await actionPost(c, 'called', sign('called', c)!, false)).status).toBe(200);
    expect(await s.cmd('HGET', K.req(c), 'status')).toBe('called');
  });

  it('cancel link sets cancelled and advances the next customer', async () => {
    const a = newRequestId();
    const b = newRequestId();
    await enqueue(a, '•••111', Date.now(), AbortSignal.timeout(2000));
    await enqueue(b, '•••222', Date.now(), AbortSignal.timeout(2000));
    await actionPost(a, 'cancel', sign('cancel', a)!, false);
    expect(await s.cmd('HGET', K.req(a), 'status')).toBe('cancelled');
    expect(await (await poll(b)).json()).toMatchObject({ status: 'open', position: 1 });
  });

  it('a cancel after dispatch marked the job called is not confirmed as cancelled', async () => {
    const id = newRequestId();
    await enqueue(id, '•••412', Date.now(), AbortSignal.timeout(2000));
    await mark(id, 'called', 'dispatcher', Date.now(), AbortSignal.timeout(2000));
    const f = await selfPost(id, 'reason=cancel', 'application/x-www-form-urlencoded');
    expect(f.headers.get('location')).toContain('state=cancel_failed');
    expect(await s.cmd('HGET', K.req(id), 'status')).toBe('called');
  });

  it('hours later: a stray Call now tap leaves the job alone, an explicit cancel really cancels it', async () => {
    const id = newRequestId();
    await enqueue(id, '•••412', Date.now() - 5 * 60 * 60_000, AbortSignal.timeout(2000), '447123456412');
    expect(await (await selfPost(id, '{"reason":"called_us"}')).json()).toEqual({ ok: true, status: 'expired' });
    expect(await s.cmd('HGET', K.req(id), 'status')).toBe('open');
    const f = await selfPost(id, 'reason=cancel', 'application/x-www-form-urlencoded');
    expect(f.headers.get('location')).toBe('/call-me-back/sent?state=cancelled');
    expect(await s.cmd('HGET', K.req(id), 'status')).toBe('cancelled');
    expect(await s.cmd('HGET', K.req(id), 'tel')).toBe('447123456412'); // kept with the job record
  });

  it('self-removal (sendBeacon JSON, text/plain, and no-JS form) sets cancelled and is idempotent', async () => {
    const id = newRequestId();
    await enqueue(id, '•••412', Date.now(), AbortSignal.timeout(2000));
    const r1 = await selfPost(id, '{"reason":"called_us"}');
    expect(await r1.json()).toEqual({ ok: true, status: 'cancelled' });
    expect(await s.cmd('HGET', K.req(id), 'by')).toBe('customer');
    expect(Number(await s.cmd('ZCARD', K.open))).toBe(0);
    const r2 = await selfPost(id, '{"reason":"cancel"}', 'text/plain;charset=UTF-8');
    expect(await r2.json()).toEqual({ ok: true, status: 'cancelled' });
    const f = await selfPost(id, 'reason=cancel', 'application/x-www-form-urlencoded');
    expect(f.status).toBe(303);
    expect(f.headers.get('location')).toBe('/call-me-back/sent?state=cancelled');
  });

  it('poll rate limit: 121st poll for one requestId in 10 min -> 429', async () => {
    const id = newRequestId();
    for (let i = 0; i < 120; i++) expect((await poll(id)).status).toBe(200);
    expect((await poll(id)).status).toBe(429);
    expect((await poll(newRequestId())).status).toBe(200); // other customer on same IP unaffected
  });

  it('Redis outage -> 503', async () => {
    s.setDown(true);
    try {
      expect((await poll(newRequestId())).status).toBe(503);
    } finally {
      s.setDown(false);
    }
  });
});
