import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/event/route';
import { EVENT_DAILY_CAP, EVENT_IP_DAILY, EVENT_TTL_SEC, capKey, eventKey, ipDayKey, normEventPath, resetEventMemo, utcDay } from '@/lib/events';
import { hashKey, normIp } from '@/lib/ratelimit';
import { LIMITS, resetMemoryLimiter } from '@/lib/ratelimit';
import { resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

const post = (body: string, headers: Record<string, string> = {}) =>
  POST(new Request('http://localhost:3000/api/event', {
    method: 'POST',
    headers: { origin: 'http://localhost:3000', 'content-type': 'text/plain;charset=UTF-8', ...headers },
    body,
  }));
const ev = (type: string, path = '/') => JSON.stringify({ type, path });

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  resetEnv();
  resetMemoryLimiter();
  resetEventMemo();
});
afterEach(() => vi.restoreAllMocks());

describe('normEventPath', () => {
  it('keeps known routes, strips query/hash/trailing slash, buckets the rest as /other', () => {
    expect(normEventPath('/')).toBe('/');
    expect(normEventPath('/prices/?utm=x#a')).toBe('/prices');
    expect(normEventPath('/q/secret-token')).toBe('/other');
    expect(normEventPath('/nope')).toBe('/other');
    expect(normEventPath(42)).toBe('/other');
  });
});

describe('POST /api/event (no Redis)', () => {
  it('accepts a text/plain beacon body -> 204, logs only type and path', async () => {
    const r = await post(ev('call_click'));
    expect(r.status).toBe(204);
    const line = vi.mocked(console.log).mock.calls.map((c) => String(c[0])).find((l) => l.includes('site_event'));
    expect(line).toBe('{"evt":"site_event","type":"call_click","path":"/"}');
  });

  it('accepts a JSON content-type too', async () => {
    expect((await post(ev('whatsapp_click'), { 'content-type': 'application/json' })).status).toBe(204);
  });

  it('rejects an unknown type, bad JSON and an oversized body', async () => {
    expect((await post(ev('page_view'))).status).toBe(400);
    expect((await post('not json')).status).toBe(400);
    expect((await post('{}')).status).toBe(400);
    expect((await post(JSON.stringify({ type: 'call_click', path: 'x'.repeat(400) }))).status).toBe(413);
  });

  it('no Origin header: accepted only with Sec-Fetch-Site: same-origin', async () => {
    const bare = (h: Record<string, string>) =>
      POST(new Request('http://localhost:3000/api/event', { method: 'POST', headers: h, body: ev('call_click') }));
    expect((await bare({ 'sec-fetch-site': 'same-origin' })).status).toBe(204);
    expect((await bare({})).status).toBe(403);
    expect((await bare({ 'sec-fetch-site': 'cross-site' })).status).toBe(403);
  });

  it('rejects a foreign origin', async () => {
    expect((await post(ev('call_click'), { origin: 'https://evil.example' })).status).toBe(403);
  });

  it(`rate limits per IP (memory pre-limit, no Redis): request ${LIMITS.eventIp + 1} is 429 with Retry-After`, async () => {
    for (let i = 0; i < LIMITS.eventIp; i++) expect((await post(ev('call_click'))).status).toBe(204);
    const r = await post(ev('call_click'));
    expect(r.status).toBe(429);
    expect(Number(r.headers.get('retry-after'))).toBeGreaterThan(0);
  });
});

describe.skipIf(!hasRedisServer())('POST /api/event (Redis)', () => {
  let s: RedisStack;
  beforeAll(async () => {
    s = await testRedis();
  });
  afterAll(async () => s?.stop());
  beforeEach(async () => {
    useRedisEnv(s);
    await s.flush();
  });

  it('counts per day/type/path with a 90-day TTL set atomically on first write', async () => {
    const day = utcDay();
    const key = eventKey(day, 'call_click', '/prices');
    expect((await post(ev('call_click', '/prices'))).status).toBe(204);
    expect(Number(await s.cmd('GET', key))).toBe(1);
    const ttl1 = Number(await s.cmd('TTL', key));
    expect(ttl1).toBeGreaterThan(EVENT_TTL_SEC - 60);
    expect(ttl1).toBeLessThanOrEqual(EVENT_TTL_SEC);
    await post(ev('call_click', '/prices?x=1'));
    expect(Number(await s.cmd('GET', key))).toBe(2);
    expect(Number(await s.cmd('TTL', key))).toBeLessThanOrEqual(ttl1); // not refreshed
    expect(Number(await s.cmd('TTL', capKey(day)))).toBeGreaterThan(0);
  });

  it('unknown paths collapse to /other; keys hold no IP or user agent', async () => {
    await post(ev('whatsapp_click', '/q/abc'), { 'user-agent': 'SecretUA/1.0' });
    const keys = (await s.cmd('KEYS', 'ev*')) as string[];
    expect(keys.sort()).toEqual([capKey(utcDay()), eventKey(utcDay(), 'whatsapp_click', '/other'), ipDayKey(utcDay(), hashKey(normIp('local')))].sort());
    for (const k of (await s.cmd('KEYS', '*')) as string[]) expect(k).not.toMatch(/SecretUA|127\.0\.0\.1|abc/);
  });

  it('cap boundary: the 5000th event of the day is counted, the 5001st is not', async () => {
    const day = utcDay();
    const key = eventKey(day, 'callback_submit', '/');
    await s.cmd('SET', capKey(day), String(EVENT_DAILY_CAP - 1));
    expect((await post(ev('callback_submit', '/'))).status).toBe(204);
    expect(Number(await s.cmd('GET', key))).toBe(1);
    expect(Number(await s.cmd('GET', capKey(day)))).toBe(EVENT_DAILY_CAP);
    expect((await post(ev('callback_submit', '/'))).status).toBe(204);
    expect(Number(await s.cmd('GET', key))).toBe(1); // unchanged: over the cap
    expect(vi.mocked(console.log).mock.calls.filter((c) => String(c[0]).includes('site_event_cap_reached')).length).toBe(1);
  });

  it('cap memo: after the cap is seen, this instance makes no Redis calls and logs the cap once', async () => {
    const day = utcDay();
    await s.cmd('SET', capKey(day), String(EVENT_DAILY_CAP));
    await post(ev('call_click')); // script returns 0 -> memo set
    s.setDown(true); // any further Redis call would log site_event_unavailable
    try {
      for (let i = 0; i < 3; i++) expect((await post(ev('call_click'))).status).toBe(204);
      const lines = vi.mocked(console.log).mock.calls.map((c) => String(c[0]));
      expect(lines.some((l) => l.includes('site_event_unavailable') || l.includes('ratelimit_unavailable'))).toBe(false);
      expect(lines.filter((l) => l.includes('site_event_cap_reached')).length).toBe(1);
    } finally {
      s.setDown(false);
    }
  });

  it(`per-IP daily limit: over ${EVENT_IP_DAILY}/day -> 429 and nothing counted`, async () => {
    const day = utcDay();
    await s.cmd('SET', ipDayKey(day, hashKey(normIp('local'))), String(EVENT_IP_DAILY));
    expect((await post(ev('call_click'))).status).toBe(429);
    expect(await s.cmd('GET', eventKey(day, 'call_click', '/'))).toBeNull();
    expect(await s.cmd('GET', capKey(day))).toBeNull();
  });

  it('Redis outage -> still 204 and logs site_event_unavailable', async () => {
    s.setDown(true);
    try {
      expect((await post(ev('call_click'))).status).toBe(204);
      expect(vi.mocked(console.log).mock.calls.some((c) => String(c[0]).includes('site_event_unavailable'))).toBe(true);
    } finally {
      s.setDown(false);
    }
  });
});
