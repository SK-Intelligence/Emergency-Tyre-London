import { randomUUID } from 'node:crypto';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as route from '@/app/api/callback/route';
import { formToInput, utmFromReferer } from '@/app/api/callback/handler';
import type { CallbackResponse } from '@/lib/callback-contract';
import { site } from '@/lib/config';
import { resetMemoryIdempotency } from '@/lib/idempotency';
import { K } from '@/lib/queue';
import { hit, pagingCircuitBuckets, resetMemoryLimiter } from '@/lib/ratelimit';
import { CIRCUIT_ALERT_KEY, resetCircuitAlert } from '@/lib/delivery/circuit';
import { createDeadline } from '@/lib/deadline';
import { eventKey, sourceKey, utcDay } from '@/lib/events';
import { readFileSync } from 'node:fs';
import { JOB_TTL_MS, verify } from '@/lib/sign';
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
  resetCircuitAlert();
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
    expect({ ...b, serverNow: 0 }).toEqual({ ...a, serverNow: 0 });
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

  it('plain form: a shared pin reaches dispatch as a map location; bad numbers fall back to the typed place', () => {
    const loc = (f: Record<string, string>) => formToInput(new URLSearchParams(f)).location;
    expect(loc({ lat: '51.507400', lng: '-0.000001', accuracy: '12' })).toEqual({ kind: 'geo', lat: 51.5074, lng: -0.000001, accuracy: 12 });
    expect(loc({ lat: '51.5', lng: '-0.1', accuracy: '12', adjusted: '1' })).toEqual({ kind: 'geo', lat: 51.5, lng: -0.1, adjusted: true });
    expect(loc({ lat: '51.5', lng: '-0.1', accuracy: '-3' })).toEqual({ kind: 'geo', lat: 51.5, lng: -0.1 });
    for (const bad of [{ lat: '', lng: '' }, { lat: '51.5' }, { lat: '1e3', lng: '0' }, { lat: 'NaN', lng: 'x' }, {}] as Record<string, string>[])
      expect(loc({ ...bad, location: 'NW4 3FP' })).toEqual({ kind: 'text', text: 'NW4 3FP' });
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

  it('logs callback_submit with the source page and same-origin utm tags only (conversion measurement)', async () => {
    const events = () => logs.map((l) => JSON.parse(l)).filter((e) => e.evt === 'callback_submit');
    await post(payload(), {
      headers: { referer: `${ORIGIN}/mobile-tyre-fitting/barnet?utm_source=gbp&utm_medium=organic&utm_campaign=profile&utm_term=x` },
    });
    expect(events()).toEqual([
      expect.objectContaining({ mode: 'paged', source: '/mobile-tyre-fitting/barnet', utm_source: 'gbp', utm_medium: 'organic', utm_campaign: 'profile' }),
    ]);
    expect(events()[0]).not.toHaveProperty('utm_term');
    expect(Object.keys(events()[0]).sort()).toEqual(['evt', 'mode', 'requestId', 'source', 'utm_campaign', 'utm_medium', 'utm_source']);

    logs = [];
    // Distinct phones: the same phone is limited to 3 callbacks per 10 minutes.
    await post(payload({ phone: '07123 456501' }), { headers: { referer: 'https://evil.example/?utm_source=spam' } });
    await post(payload({ phone: '07123 456502' }), { headers: { referer: `${ORIGIN}/?utm_source=${encodeURIComponent('Jo Bloggs 07123 456412')}&utm_medium=cpc` } });
    await post(payload({ phone: '07123 456503' }), { headers: { referer: 'not a url' } });
    const [cross, freeText, junk] = events();
    expect(cross).not.toHaveProperty('utm_source');
    expect(freeText).not.toHaveProperty('utm_source');
    expect(freeText.utm_medium).toBe('cpc');
    expect(junk.source).toBe('/mobile-tyre-fitting/barnet');

    logs = [];
    stub.setMode('fail');
    await post(payload({ phone: '07123 456504' }));
    expect(events()).toEqual([]);
  });

  it('drops utm values that look like phone numbers', () => {
    const ref = (q: string) => utmFromReferer(`${ORIGIN}/?${q}`, 'localhost:3000');
    expect(ref('utm_source=07123456412&utm_medium=cpc')).toEqual({ utm_medium: 'cpc' });
    expect(ref('utm_source=071-2345.6412')).toEqual({});
    expect(ref('utm_source=gbp&utm_campaign=spring2026')).toEqual({ utm_source: 'gbp', utm_campaign: 'spring2026' });
  });

  it('a malformed Host never fails a delivered callback (measurement cannot throw)', async () => {
    for (const [i, host] of ['x:abc', 'bad host'].entries()) {
      const r = await post(payload({ phone: `07123 45660${i}` }), { headers: { host, referer: `${ORIGIN}/?utm_source=gbp` } });
      const body = (await r.json()) as CallbackResponse;
      expect(body.mode, host).not.toBe('failed');
      expect(body.ok, host).toBe(true);
    }
    expect(utmFromReferer(`${ORIGIN}/?utm_source=gbp`, 'bad host')).toEqual({});
    expect(utmFromReferer('::not a url', 'localhost:3000')).toEqual({});
  });
});

describe('POST /api/callback — security review fixes', () => {
  beforeEach(() => resetEnv(channelEnv(stub.url)));
  const waDeliveries = () => stub.deliveries.filter((d) => d.channel === 'whatsapp').length;
  /** On Vercel the *_API_BASE seam is inert, so send the real hosts to the stub instead. */
  const realHostsToStub = () => {
    const real = globalThis.fetch;
    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const u = String(input)
        .replace('https://graph.facebook.com', `${stub.url}/wa`)
        .replace('https://api.resend.com', `${stub.url}/resend`);
      return real(u, init);
    });
  };
  const vercelPost = (body: unknown, ip: string) =>
    post(body, { headers: { origin: 'https://etl.vercel.app', host: 'etl.vercel.app', 'x-forwarded-proto': 'https', 'x-real-ip': ip } });

  it('review HIGH #1: a replay returns a fresh serverNow with the same requestId and deadline', async () => {
    const p = payload();
    const a = (await (await post(p)).json()) as CallbackResponse;
    await new Promise((r) => setTimeout(r, 300));
    const b = (await (await post(p)).json()) as CallbackResponse;
    expect(b.requestId).toBe(a.requestId);
    expect(b.deadline).toBe(a.deadline);
    expect(b.serverNow - a.serverNow).toBeGreaterThanOrEqual(250);
    expect(Math.abs(b.serverNow - Date.now())).toBeLessThan(1000);
  });

  it('#6 idempotency key is scoped to the phone: same key + different phone is a new request', async () => {
    const p = payload();
    const a = (await (await post(p)).json()) as CallbackResponse;
    const b = (await (await post({ ...p, phone: '07123456999' })).json()) as CallbackResponse;
    expect(b.requestId).not.toBe(a.requestId);
    expect(waDeliveries()).toBe(2);
    const c = (await (await post(p)).json()) as CallbackResponse; // same key + same phone: replay
    expect(c.requestId).toBe(a.requestId);
    expect(waDeliveries()).toBe(2);
  });

  it('#7 cb_ip is charged before the claim: once the IP ceiling is hit, even a replay is 429', async () => {
    const first = payload({ phone: '07100000000' });
    expect((await post(first)).status).toBe(200);
    for (let i = 1; i < 20; i++) expect((await post(payload({ phone: `071000000${String(i).padStart(2, '0')}` }))).status).toBe(200);
    const replay = await post(first);
    expect(replay.status).toBe(429);
    expect(Number(replay.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('#11b off Vercel, x-forwarded-for / x-real-ip are ignored (all requests are "local")', async () => {
    for (let i = 0; i < 20; i++) {
      const r = await post(payload({ phone: `071000001${String(i).padStart(2, '0')}` }), { ip: `198.51.100.${i}`, headers: { 'x-real-ip': `203.0.113.${i}` } });
      expect(r.status).toBe(200);
    }
    expect((await post(payload({ phone: '07100000299' }), { ip: '192.0.2.200' })).status).toBe(429);
  });

  it('#11b on Vercel, ipAddress() (x-real-ip) separates clients', async () => {
    process.env.VERCEL_ENV = 'preview';
    process.env.VERCEL_URL = 'etl.vercel.app';
    realHostsToStub();
    for (let i = 0; i < 20; i++) expect((await vercelPost(payload({ phone: `071000003${String(i).padStart(2, '0')}` }), '203.0.113.1')).status).toBe(200);
    expect((await vercelPost(payload({ phone: '07100000399' }), '203.0.113.1')).status).toBe(429);
    expect((await vercelPost(payload({ phone: '07100000399' }), '203.0.113.2')).status).toBe(200);
  });

  it('#2 same phone from rotating IPs: the 4th request is 429 (cb_ph)', async () => {
    process.env.VERCEL_ENV = 'preview';
    process.env.VERCEL_URL = 'etl.vercel.app';
    realHostsToStub();
    for (let i = 0; i < 3; i++) expect((await vercelPost(payload(), `203.0.113.${10 + i}`)).status).toBe(200);
    expect((await vercelPost(payload(), '203.0.113.99')).status).toBe(429);
  });

  it('#2 global paging circuit open -> 200 email_only, no WhatsApp sent, logs paging_circuit_open', async () => {
    for (let i = 0; i < site.queue.pagingCircuitPer10Min; i++) await hit(pagingCircuitBuckets(), createDeadline(5000));
    const r = await post(payload());
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true, mode: 'email_only', deadline: null });
    // no customer page (the only WhatsApp send is the one-off channel_alert to dispatch)
    const tpl = (d: (typeof stub.deliveries)[number]) => (d.body as { template?: { name?: string } }).template?.name;
    expect(stub.deliveries.filter((d) => d.channel === 'whatsapp' && tpl(d) === 'callback_request')).toHaveLength(0);
    expect(stub.deliveries.filter((d) => d.channel === 'email' && String((d.body as { subject?: string }).subject).includes('Callback request'))).toHaveLength(1);
    expect(logs.join('\n')).toContain('"paging_circuit_open"');
  });

  const tripCircuit = async () => {
    for (let i = 0; i < site.queue.pagingCircuitPer10Min; i++) await hit(pagingCircuitBuckets(), createDeadline(5000));
  };
  const alertSends = () =>
    stub.deliveries.filter(
      (d) =>
        (d.body as { template?: { name?: string } }).template?.name === 'channel_alert' ||
        String((d.body as { subject?: string }).subject ?? '').includes('paging paused'),
    );

  it('re-check #1: circuit trip alerts dispatch exactly once per window (WhatsApp channel_alert + email)', async () => {
    await tripCircuit();
    expect((await (await post(payload())).json()) as CallbackResponse).toMatchObject({ mode: 'email_only' });
    const sent = alertSends();
    expect(sent.map((d) => d.channel).sort()).toEqual(['email', 'whatsapp']);
    const wa = sent.find((d) => d.channel === 'whatsapp')!.body as { template: { components: Array<{ parameters: Array<{ text: string }> }> } };
    expect(wa.template.components[0].parameters[0].text).toContain('PAUSED');
    const em = sent.find((d) => d.channel === 'email')!.body as { text: string };
    expect(em.text).toContain('Paging paused — too many requests');
    expect(logs.join('\n')).toContain('"circuit_alert"');
    // second trip inside the window: no new alert
    expect((await (await post(payload())).json()) as CallbackResponse).toMatchObject({ mode: 'email_only' });
    expect(alertSends()).toHaveLength(2);
  });

  it('re-check #1: alert failure is logged and does not change the customer response', async () => {
    await tripCircuit();
    const real = globalThis.fetch;
    vi.spyOn(globalThis, 'fetch').mockImplementation((input, init) => {
      const b = String(init?.body ?? '');
      if (b.includes('channel_alert') || b.includes('paging paused')) return Promise.reject(new Error('alert down'));
      return real(input, init);
    });
    const r = await post(payload());
    expect(r.status).toBe(200);
    expect(await r.json()).toMatchObject({ ok: true, mode: 'email_only' });
    expect(alertSends()).toHaveLength(0);
    expect(logs.join('\n')).toContain('"circuit_alert_failed"');
  });

  it('re-check #1: skipped (and logged) when the request budget is nearly spent', async () => {
    const { alertCircuitOpen } = await import('@/lib/delivery/circuit');
    expect(await alertCircuitOpen(createDeadline(100))).toBe('skipped');
    expect(logs.join('\n')).toContain('"circuit_alert_skipped"');
    expect(alertSends()).toHaveLength(0);
  });

  it('#2 the circuit is only charged when WhatsApp is configured (dev mode never trips it)', async () => {
    resetEnv({ CALLBACK_DEV_MODE: '1' });
    for (let i = 0; i < site.queue.pagingCircuitPer10Min + 2; i++) {
      const b = (await (await post(payload({ phone: `071000004${String(i).padStart(2, '0')}` }))).json()) as CallbackResponse;
      if (i < 20) expect(b.mode).toBe('dev'); // IP ceiling (20) applies after that
    }
    expect(logs.join('\n')).not.toContain('"paging_circuit_open"');
  });

  it('#3 a location with a link or bidi control is 400 and never delivered', async () => {
    expect((await post(payload({ location: { kind: 'text', text: 'call www.evil.test' } }))).status).toBe(400);
    expect((await post(payload({ location: { kind: 'text', text: 'A406 \u202Eetirw' } }))).status).toBe(400);
    expect(stub.deliveries).toHaveLength(0);
  });

  it('#10 next.config sends CSP-Report-Only (frame-ancestors none, form-action self) and X-Frame-Options DENY', () => {
    const cfg = readFileSync('next.config.ts', 'utf8');
    expect(cfg).toContain("key: 'Content-Security-Policy-Report-Only'");
    for (const d of ["default-src 'self'", "frame-ancestors 'none'", "form-action 'self'", "base-uri 'none'", "connect-src 'self'"]) expect(cfg).toContain(d);
    expect(cfg).toMatch(/X-Frame-Options', value: 'DENY'/);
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

  it('both channels fail -> the queue entry is deleted entirely (no alert references it)', async () => {
    stub.setMode('fail');
    expect((await post(payload())).status).toBe(502);
    expect(Number(await s.cmd('ZCARD', K.open))).toBe(0);
    expect(Number(await s.cmd('ZCARD', K.age))).toBe(0);
    expect((await s.cmd('KEYS', 'q:req:*')) as string[]).toEqual([]);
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
    // same response except serverNow, which is fresh on a replay
    expect({ ...b2, serverNow: 0 }).toEqual({ ...b1, serverNow: 0 });
    expect(stub.deliveries.filter((d) => d.channel === 'whatsapp')).toHaveLength(1);
    expect(Number(await s.cmd('ZCARD', K.open))).toBe(1);
    expect(logs.join('\n')).toContain('"idem_wait"');
  });

  it('re-check #1 (Redis): SET q:circuit:alerted NX EX 600 — one alert per window across requests', async () => {
    for (let i = 0; i < site.queue.pagingCircuitPer10Min; i++) await hit(pagingCircuitBuckets(), createDeadline(5000));
    await post(payload());
    await post(payload({ phone: '07123456999' }));
    expect(await s.cmd('GET', CIRCUIT_ALERT_KEY)).toBe('1');
    const ttl = Number(await s.cmd('TTL', CIRCUIT_ALERT_KEY));
    expect(ttl).toBeGreaterThan(590);
    const alerts = stub.deliveries.filter((d) => (d.body as { template?: { name?: string } }).template?.name === 'channel_alert');
    expect(alerts).toHaveLength(1);
  });

  it('review MEDIUM #5: email_only leaves the live queue (queue:null) but keeps its record for the dispatcher', async () => {
    const first = (await (await post(payload())).json()) as CallbackResponse; // paged, position 1
    stub.setMode('email_only');
    const r = await post(payload({ phone: '07123456999' }));
    const b = (await r.json()) as CallbackResponse;
    expect(b).toMatchObject({ ok: true, mode: 'email_only', deadline: null, queue: null });
    // record kept: status open, normal TTL, masked digits for the /q/ confirm page
    expect(await s.cmd('HGET', K.req(b.requestId), 'status')).toBe('open');
    expect(await s.cmd('HGET', K.req(b.requestId), 'masked')).toBe('•••999');
    expect(Number(await s.cmd('TTL', K.req(b.requestId)))).toBeGreaterThan(JOB_TTL_MS / 1000 - 10);
    // but out of the live queue: not ranked, not in the stale index
    expect(Number(await s.cmd('ZCARD', K.open))).toBe(1); // only the paged one
    expect(await s.cmd('ZRANK', K.open, b.requestId)).toBeNull();
    expect(await s.cmd('ZSCORE', K.age, b.requestId)).toBeNull();
    // polling the detached entry: open, no position
    const { GET } = await import('@/app/api/queue/[requestId]/route');
    const poll = await GET(new Request(`${ORIGIN}/api/queue/${b.requestId}`), { params: Promise.resolve({ requestId: b.requestId }) });
    expect(await poll.json()).toMatchObject({ status: 'open', position: null });
    // the emailed Mark-as-called link still works on it
    const email = stub.deliveries.filter((d) => d.channel === 'email').at(-1)!.body as { text: string };
    const link = new URL(email.text.match(/Mark as called: (\S+)/)![1]);
    expect(link.pathname).toBe(`/api/queue/${b.requestId}/called`);
    const { POST: markPost } = await import('@/app/api/queue/[requestId]/[action]/route');
    const marked = await markPost(
      new Request(`${ORIGIN}${link.pathname}`, {
        method: 'POST',
        headers: { origin: ORIGIN, host: 'localhost:3000', 'content-type': 'application/json' },
        body: JSON.stringify({ sig: link.searchParams.get('sig') }),
      }),
      { params: Promise.resolve({ requestId: b.requestId, action: 'called' }) },
    );
    expect(await marked.json()).toMatchObject({ ok: true, status: 'called', changed: true });
    stub.setMode('paged');
    const c = (await (await post(payload({ phone: '07123456888' }))).json()) as CallbackResponse;
    expect(c.queue).toEqual({ position: 2 }); // not inflated by the email_only request
    expect(first.queue).toEqual({ position: 1 });
  });

  it('review HIGH #1 (Redis): replay serverNow is fresh', async () => {
    const p = payload();
    const a = (await (await post(p)).json()) as CallbackResponse;
    await new Promise((r) => setTimeout(r, 300));
    const b = (await (await post(p)).json()) as CallbackResponse;
    expect(b).toMatchObject({ requestId: a.requestId, deadline: a.deadline, queue: a.queue });
    expect(b.serverNow - a.serverNow).toBeGreaterThanOrEqual(250);
  });

  it('counts a delivered plain-form request once in the daily totals; not a replay, a failure or a chat request', async () => {
    const day = utcDay();
    const byPage = eventKey(day, 'callback_submit', '/mobile-tyre-fitting/barnet');
    const bySource = sourceKey(day, 'callback_submit', 'unknown');
    const formPost = (over: Record<string, string> = {}) =>
      post(null, {
        raw: new URLSearchParams({
          phone: '07123 456412', safe: 'yes', location: 'NW4 3FP', problem: 'puncture',
          source: '/mobile-tyre-fitting/barnet', idempotencyKey: randomUUID(), website: '', ...over,
        }).toString(),
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
      });
    const key = randomUUID();
    expect((await formPost({ idempotencyKey: key })).headers.get('location')).toContain('state=paged');
    expect(await s.cmd('GET', byPage)).toBe('1');
    expect(await s.cmd('GET', bySource)).toBe('1');
    expect(Number(await s.cmd('TTL', bySource))).toBeGreaterThan(0);

    await formPost({ idempotencyKey: key }); // double tap
    await formPost({ phone: '123' }); // rejected
    await formPost({ phone: '07123 456413', website: 'bot' }); // honeypot
    await post(payload({ phone: '07123 456414' })); // chat: its browser beacon counts it
    stub.setMode('fail');
    expect((await formPost({ phone: '07123 456415' })).headers.get('location')).toContain('state=failed');
    expect(await s.cmd('GET', byPage)).toBe('1');
    expect(await s.cmd('GET', bySource)).toBe('1');
  });

  it('a count that cannot be stored never fails a delivered form request', async () => {
    const { countFormCallback } = await import('@/lib/form-count');
    s.setDown(true);
    try {
      await expect(countFormCallback('/', '203.0.113.9')).resolves.toBeUndefined();
      const raw = new URLSearchParams({
        phone: '07123 456416', safe: 'yes', location: 'NW4 3FP', problem: 'puncture',
        source: '/call-me-back', idempotencyKey: randomUUID(), website: '',
      }).toString();
      const r = await post(null, { raw, headers: { 'content-type': 'application/x-www-form-urlencoded' } });
      expect(r.headers.get('location')).toContain('state=paged');
    } finally {
      s.setDown(false);
    }
    expect(logs.join('\n')).toContain('form_count_unavailable');
    expect(logs.join('\n')).not.toContain('203.0.113.9');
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
