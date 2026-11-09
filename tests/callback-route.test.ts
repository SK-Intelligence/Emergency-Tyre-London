import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as route from '@/app/api/callback/route';
import type { CallbackResponse } from '@/lib/callback-contract';
import { site } from '@/lib/config';
import { resetMemoryIdempotency } from '@/lib/idempotency';
import { K } from '@/lib/queue';
import { resetMemoryLimiter } from '@/lib/ratelimit';
import { verify } from '@/lib/sign';
import { type StubServer, startStubServer } from '@/scripts/stub-channels';
import { channelEnv, resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

const ORIGIN = 'http://localhost:3000';
let ipSeq = 0;

function payload(over: Record<string, unknown> = {}) {
  return {
    phone: '07123 456412',
    safe: true,
    location: { kind: 'geo', lat: 51.58123, lng: -0.22456 },
    problem: 'puncture',
    source: '/mobile-tyre-fitting/barnet',
    idempotencyKey: randomUUID(),
    ...over,
  };
}

function post(body: unknown, opts: { headers?: Record<string, string>; raw?: string; ip?: string } = {}) {
  return route.POST(
    new Request(`${ORIGIN}/api/callback`, {
      method: 'POST',
      headers: {
        origin: ORIGIN,
        host: 'localhost:3000',
        'content-type': 'application/json',
        'x-forwarded-for': opts.ip ?? `10.0.0.${++ipSeq % 250}`,
        ...opts.headers,
      },
      body: opts.raw ?? JSON.stringify(body),
    }),
  );
}

type WaBody = { template: { components: Array<{ parameters: Array<{ text: string }> }> } };
const waParams = (stub: StubServer, i: number) =>
  (stub.deliveries.filter((d) => d.channel === 'whatsapp')[i].body as WaBody).template.components[0].parameters.map((p) => p.text);

let stub: StubServer;
let logs: string[] = [];
beforeAll(async () => {
  stub = await startStubServer(0);
});
afterAll(async () => stub?.close());
beforeEach(() => {
  logs = [];
  vi.spyOn(console, 'log').mockImplementation((...a) => void logs.push(a.map(String).join(' ')));
  vi.spyOn(console, 'error').mockImplementation((...a) => void logs.push(a.map(String).join(' ')));
  resetMemoryIdempotency();
  resetMemoryLimiter();
  stub.reset();
});
afterEach(() => vi.restoreAllMocks());

describe('POST /api/callback — request guards (no Redis)', () => {
  beforeEach(() => resetEnv(channelEnv(stub.url)));

  it('route config: nodejs runtime, lhr1, only POST exported (other methods 405)', () => {
    expect(route.runtime).toBe('nodejs');
    expect(route.preferredRegion).toBe('lhr1');
    expect(route.dynamic).toBe('force-dynamic');
    expect(Object.keys(route).filter((k) => /^[A-Z]+$/.test(k))).toEqual(['POST']);
  });

  it('413 over 4 KB (by content-length and by streamed size)', async () => {
    const big = JSON.stringify(payload({ pad: 'x'.repeat(5000) }));
    expect((await post(null, { raw: big })).status).toBe(413);
    expect(stub.deliveries).toHaveLength(0);
  });

  it('403 for a foreign Origin and for a missing Origin without Sec-Fetch-Site', async () => {
    expect((await post(payload(), { headers: { origin: 'https://evil.test' } })).status).toBe(403);
    const req = new Request(`${ORIGIN}/api/callback`, {
      method: 'POST',
      headers: { host: 'localhost:3000', 'content-type': 'application/json' },
      body: JSON.stringify(payload()),
    });
    expect((await route.POST(req)).status).toBe(403);
  });

  it('localhost Origin is 403 once VERCEL_ENV is set (preview)', async () => {
    process.env.VERCEL_ENV = 'preview';
    const r = await post(payload(), { headers: { host: 'etl-abc.vercel.app', 'x-forwarded-proto': 'https' } });
    expect(r.status).toBe(403);
  });

  it('400 for invalid JSON, invalid phone, unknown fields', async () => {
    expect((await post(null, { raw: '{nope' })).status).toBe(400);
    const r = await post(payload({ phone: '02079460123' }));
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ ok: false, error: 'invalid', fields: ['phone'] });
    expect((await post(payload({ extra: 1 }))).status).toBe(400);
    expect(stub.deliveries).toHaveLength(0);
  });

  it('honeypot -> silent 200, nothing delivered', async () => {
    const r = await post(payload({ website: 'http://spam.test' }));
    expect(r.status).toBe(200);
    expect(((await r.json()) as CallbackResponse).mode).toBe('email_only');
    expect(stub.deliveries).toHaveLength(0);
  });

  it('paged without a queue: top-level deadline = createdAt + baseSec, serverNow, queue null', async () => {
    const t0 = Date.now();
    const r = await post(payload());
    expect(r.status).toBe(200);
    expect(r.headers.get('cache-control')).toContain('no-store');
    const b = (await r.json()) as CallbackResponse;
    expect(b).toMatchObject({ ok: true, mode: 'paged', queue: null });
    expect(b.requestId).toMatch(/^[A-Za-z0-9_-]{22}$/);
    expect(b.deadline! - t0).toBeGreaterThanOrEqual(site.queue.baseSec * 1000);
    expect(b.deadline! - t0).toBeLessThan(site.queue.baseSec * 1000 + 2000);
    expect(Math.abs(b.serverNow - Date.now())).toBeLessThan(2000);
    expect(waParams(stub, 0)[6]).toBe('—');
  });

  it('email_only: deadline null', async () => {
    stub.setMode('email_only');
    const b = (await (await post(payload())).json()) as CallbackResponse;
    expect(b).toMatchObject({ ok: true, mode: 'email_only', deadline: null });
  });

  it('both channels fail -> 502 failed', async () => {
    stub.setMode('fail');
    const r = await post(payload());
    expect(r.status).toBe(502);
    expect(await r.json()).toMatchObject({ ok: false, mode: 'failed', deadline: null, queue: null });
  });

  it('dev mode when no channel is configured (off production); refused on VERCEL_ENV=production', async () => {
    resetEnv({ CALLBACK_DEV_MODE: '1' });
    const b = (await (await post(payload())).json()) as CallbackResponse;
    expect(b.mode).toBe('dev');
    expect(b.deadline).not.toBeNull();
    resetEnv({ CALLBACK_DEV_MODE: '1', VERCEL_ENV: 'production' });
    const r = await post(payload(), { headers: { origin: site.domain } });
    expect(r.status).toBe(502);
  });

  it('*_API_BASE seam is ignored when VERCEL_ENV is set (calls go to the real hosts)', async () => {
    process.env.VERCEL_ENV = 'preview';
    process.env.VERCEL_URL = 'etl.vercel.app';
    const real = globalThis.fetch;
    const hosts: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const u = new URL(String(input));
      hosts.push(u.host);
      if (u.host === 'graph.facebook.com' || u.host === 'api.resend.com') return new Response('{}', { status: 500 });
      return real(input, init);
    });
    await post(payload(), { headers: { origin: 'https://etl.vercel.app' } });
    expect(hosts.sort()).toEqual(['api.resend.com', 'graph.facebook.com']);
    expect(stub.deliveries).toHaveLength(0);
  });

  it('same idempotency key twice -> identical body, one delivery (memory mode)', async () => {
    const p = payload();
    const a = await (await post(p)).json();
    const b = await (await post(p)).json();
    expect(b).toEqual(a);
    expect(stub.deliveries.filter((d) => d.channel === 'whatsapp')).toHaveLength(1);
  });

  it('502 then same-key retry reaches the channels again', async () => {
    const p = payload();
    stub.setMode('fail');
    expect((await post(p)).status).toBe(502);
    stub.setMode('paged');
    const r = await post(p);
    expect(r.status).toBe(200);
    expect(stub.deliveries.filter((d) => d.channel === 'whatsapp')).toHaveLength(1);
  });

  it('IP+phone limit: 4th request from the same IP and phone is 429 with Retry-After; replays not charged', async () => {
    const p1 = payload();
    expect((await post(p1, { ip: '9.9.9.9' })).status).toBe(200);
    expect((await post(p1, { ip: '9.9.9.9' })).status).toBe(200); // replay: not charged
    expect((await post(payload(), { ip: '9.9.9.9' })).status).toBe(200);
    expect((await post(payload(), { ip: '9.9.9.9' })).status).toBe(200);
    const r = await post(payload(), { ip: '9.9.9.9' });
    expect(r.status).toBe(429);
    expect(Number(r.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('form-urlencoded (no-JS) -> 303 to /call-me-back/sent', async () => {
    const form = new URLSearchParams({
      phone: '07123456412',
      safe: 'yes',
      location: 'A406 by Brent Cross, NW4 3FP',
      problem: 'blowout',
      source: '/call-me-back',
      idempotencyKey: randomUUID(),
      website: '',
    });
    const r = await post(null, { raw: form.toString(), headers: { 'content-type': 'application/x-www-form-urlencoded' } });
    expect(r.status).toBe(303);
    const loc = new URL(r.headers.get('location')!, ORIGIN);
    expect(loc.pathname).toBe('/call-me-back/sent');
    expect(loc.searchParams.get('state')).toBe('paged');
    expect(loc.searchParams.get('id')).toMatch(/^[A-Za-z0-9_-]{22}$/);

    stub.setMode('fail');
    form.set('idempotencyKey', randomUUID());
    const f = await post(null, { raw: form.toString(), headers: { 'content-type': 'application/x-www-form-urlencoded' } });
    expect(f.headers.get('location')).toBe('/call-me-back/sent?state=failed');

    form.set('phone', '123');
    const bad = await post(null, { raw: form.toString(), headers: { 'content-type': 'application/x-www-form-urlencoded' } });
    expect(bad.status).toBe(303);
    expect(bad.headers.get('location')).toBe('/call-me-back?error=phone&from=%2Fcall-me-back');
  });

  it('logs contain no IP, full phone, coordinates, location text or signature', async () => {
    await post(payload(), { ip: '203.0.113.77' });
    await post(payload({ location: { kind: 'text', text: '12 Secret Lane, NW4 3FP' } }), { ip: '203.0.113.77' });
    const all = logs.join('\n');
    expect(all).toContain('"evt":"callback"');
    expect(all).toContain('07•••412');
    expect(all).toContain('postcode:NW4');
    for (const bad of ['203.0.113.77', '+447123456412', '07123456412', '51.58', '-0.22', 'Secret Lane', 'sig=']) {
      expect(all).not.toContain(bad);
    }
  });
});

describe.skipIf(!hasRedisServer())('POST /api/callback — with the Redis queue', () => {
  let s: RedisStack;
  beforeAll(async () => {
    s = await testRedis();
  });
  afterAll(async () => s?.stop());
  beforeEach(async () => {
    resetEnv(channelEnv(stub.url));
    useRedisEnv(s);
    await s.flush();
  });

  it('enqueue completes before the WhatsApp call: position is template param 7; deadline scales', async () => {
    const a = (await (await post(payload())).json()) as CallbackResponse;
    const b = (await (await post(payload({ phone: '07123456999' }))).json()) as CallbackResponse;
    expect(a.queue).toEqual({ position: 1 });
    expect(b.queue).toEqual({ position: 2 });
    expect(waParams(stub, 0)[6]).toBe('1st');
    expect(waParams(stub, 1)[6]).toBe('2nd');
    expect(b.deadline! - a.deadline!).toBeGreaterThanOrEqual(site.queue.perAheadSec * 1000);
    // the hash holds only the last 3 digits
    expect(await s.cmd('HGET', K.req(a.requestId), 'masked')).toBe('•••412');
  });

  it('WhatsApp buttons and email links carry valid action-scoped signatures', async () => {
    const a = (await (await post(payload())).json()) as CallbackResponse;
    const wa = stub.deliveries.find((d) => d.channel === 'whatsapp')!.body as WaBody;
    const called = new URL(`http://x/${wa.template.components[1].parameters[0].text}`);
    expect(called.pathname).toBe(`/${a.requestId}/called`);
    expect(verify('called', a.requestId, called.searchParams.get('sig'))).toBe(true);
    const email = stub.deliveries.find((d) => d.channel === 'email')!.body as { text: string };
    expect(email.text).toContain(`${ORIGIN}/api/queue/${a.requestId}/called?sig=`);
    expect(email.text).toContain(`${ORIGIN}/api/queue/${a.requestId}/cancel?sig=`);
  });

  it('both channels fail -> the queue entry is removed', async () => {
    stub.setMode('fail');
    expect((await post(payload())).status).toBe(502);
    expect(Number(await s.cmd('ZCARD', K.open))).toBe(0);
  });

  it('Redis down -> still 200 paged with queue null (queue never blocks delivery)', async () => {
    s.setDown(true);
    try {
      const r = await post(payload());
      expect(r.status).toBe(200);
      expect(await r.json()).toMatchObject({ mode: 'paged', queue: null });
      expect(logs.join('\n')).toContain('"queue_unavailable"');
    } finally {
      s.setDown(false);
    }
  });

  it('2 concurrent POSTs with the same key (first held on a slow stub) -> 1 delivery, 1 ZSET member, same body', async () => {
    stub.setMode('slow', 1500);
    const p = payload();
    const [r1, r2] = await Promise.all([post(p), new Promise((r) => setTimeout(r, 200)).then(() => post(p))]);
    const [b1, b2] = await Promise.all([r1.json(), r2.json()]);
    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(b2).toEqual(b1);
    expect(stub.deliveries.filter((d) => d.channel === 'whatsapp')).toHaveLength(1);
    expect(Number(await s.cmd('ZCARD', K.open))).toBe(1);
    expect(logs.join('\n')).toContain('"idem_wait"');
  });

  it('502 then same-key retry re-attempts delivery (marker deleted, not cached)', async () => {
    const p = payload();
    stub.setMode('fail');
    expect((await post(p)).status).toBe(502);
    expect(await s.cmd('GET', `q:idem:${p.idempotencyKey}`)).toBeNull();
    stub.setMode('paged');
    expect((await post(p)).status).toBe(200);
    expect(stub.deliveries.filter((d) => d.channel === 'whatsapp')).toHaveLength(1);
  });
});
