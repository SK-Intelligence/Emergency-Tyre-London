import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/event/route';
import {
  AI_EVENT_DAILY_CAP,
  AI_EVENT_IP_DAILY,
  EVENT_DAILY_CAP,
  EVENT_IP_DAILY,
  EVENT_TTL_SEC,
  OVER_LIMIT_MEMO_MAX,
  aiCapKey,
  aiEventKey,
  aiIpDayKey,
  capKey,
  eventKey,
  ipDayKey,
  markOverIpLimit,
  normEventPath,
  overIpLimitToday,
  resetEventMemo,
  utcDay,
} from '@/lib/events';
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
const ai = (src: unknown, path = '/') => JSON.stringify({ type: 'ai_landing', path, src });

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

describe('over-limit memo', () => {
  it('is per day and scope, bounded (oldest dropped), and cleared on a new day', () => {
    markOverIpLimit('20261124', 'main', 'a');
    expect(overIpLimitToday('20261124', 'main', 'a')).toBe(true);
    expect(overIpLimitToday('20261124', 'ai', 'a')).toBe(false);
    expect(overIpLimitToday('20261125', 'main', 'a')).toBe(false);
    for (let i = 0; i < OVER_LIMIT_MEMO_MAX; i++) markOverIpLimit('20261124', 'ai', `h${i}`);
    expect(overIpLimitToday('20261124', 'main', 'a')).toBe(false); // evicted as the oldest
    expect(overIpLimitToday('20261124', 'ai', `h${OVER_LIMIT_MEMO_MAX - 1}`)).toBe(true);
    markOverIpLimit('20261125', 'ai', 'b');
    expect(overIpLimitToday('20261124', 'ai', 'h1')).toBe(false);
    expect(overIpLimitToday('20261125', 'ai', 'b')).toBe(true);
  });
});

describe('POST /api/event (no Redis)', () => {
  it('accepts a text/plain beacon body -> 204, logs only type and path', async () => {
    const r = await post(ev('call_click'));
    expect(r.status).toBe(204);
    const line = vi.mocked(console.log).mock.calls.map((c) => String(c[0])).find((l) => l.includes('site_event'));
    expect(line).toBe('{"evt":"site_event","type":"call_click","path":"/"}');
  });

  it('accepts an allow-listed visit source and refuses anything else', async () => {
    const from = (v: unknown) => post(JSON.stringify({ type: 'call_click', path: '/', from: v }));
    expect((await from('ad')).status).toBe(204);
    for (const bad of ['gclid=abc', 'google', '', null, 1, 'constructor']) expect((await from(bad)).status).toBe(400);
    expect((await post(ev('email_click'))).status).toBe(204);
    expect((await post(ev('message_click'))).status).toBe(204);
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

  it('ai_landing: valid src -> 204, log carries only type, src and path', async () => {
    const r = await post(ai('chatgpt', '/prices?utm_source=chatgpt.com'), { referer: 'https://chatgpt.com/', 'user-agent': 'SecretUA/1.0' });
    expect(r.status).toBe(204);
    const line = vi.mocked(console.log).mock.calls.map((c) => String(c[0])).find((l) => l.includes('site_event'));
    expect(line).toBe('{"evt":"site_event","type":"ai_landing","src":"chatgpt","path":"/prices"}');
    expect(Object.keys(JSON.parse(line!))).toEqual(['evt', 'type', 'src', 'path']); // no referrer, UA or IP field
    expect(line).not.toMatch(/chatgpt\.com|SecretUA/);
  });

  it('ai_landing: missing, unknown or non-string src -> 400', async () => {
    expect((await post(ev('ai_landing'))).status).toBe(400);
    for (const src of ['chatgpt.com', 'google', 'ChatGPT', '', null, 1, ['chatgpt'], 'constructor', '__proto__'])
      expect((await post(ai(src))).status).toBe(400);
  });

  it('src on any other type -> 400', async () => {
    for (const type of ['call_click', 'whatsapp_click', 'callback_submit']) {
      expect((await post(JSON.stringify({ type, path: '/', src: 'chatgpt' }))).status).toBe(400);
      expect((await post(JSON.stringify({ type, path: '/', src: null }))).status).toBe(400);
    }
  });

  it(`ai_landing has its own per-IP pre-limit (${LIMITS.aiEventIp}/10 min) and never starves call_click`, async () => {
    for (let i = 0; i < LIMITS.aiEventIp; i++) expect((await post(ai('perplexity'))).status).toBe(204);
    expect((await post(ai('perplexity'))).status).toBe(429);
    for (let i = 0; i < LIMITS.eventIp; i++) expect((await post(ev('call_click'))).status).toBe(204);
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

  it('counts the visit source beside the page, with its own TTL', async () => {
    for (const from of ['ad', 'ad', 'search']) expect((await post(JSON.stringify({ type: 'call_click', path: '/', from }))).status).toBe(204);
    expect(Number(await s.cmd('GET', `evs:${utcDay()}:call_click:ad`))).toBe(2);
    expect(Number(await s.cmd('GET', `evs:${utcDay()}:call_click:search`))).toBe(1);
    expect(Number(await s.cmd('GET', eventKey(utcDay(), 'call_click', '/')))).toBe(3);
    expect(Number(await s.cmd('TTL', `evs:${utcDay()}:call_click:ad`))).toBeGreaterThan(EVENT_TTL_SEC - 60);
  });

  it('unknown paths collapse to /other; keys hold no IP or user agent', async () => {
    await post(ev('whatsapp_click', '/q/abc'), { 'user-agent': 'SecretUA/1.0' });
    const keys = (await s.cmd('KEYS', 'ev*')) as string[];
    expect(keys.sort()).toEqual([capKey(utcDay()), eventKey(utcDay(), 'whatsapp_click', '/other'), `evs:${utcDay()}:whatsapp_click:unknown`, ipDayKey(utcDay(), hashKey(normIp('local')))].sort());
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

  it('ai_landing is counted under ev:<day>:ai_landing:<src>:<path>, with its own day and cap keys', async () => {
    const day = utcDay();
    expect((await post(ai('claude', '/prices/'), { 'user-agent': 'SecretUA/1.0', referer: 'https://claude.ai/chat/x' })).status).toBe(204);
    expect(Number(await s.cmd('GET', aiEventKey(day, 'claude', '/prices')))).toBe(1);
    expect(Number(await s.cmd('TTL', aiEventKey(day, 'claude', '/prices')))).toBeGreaterThan(EVENT_TTL_SEC - 60);
    const keys = ((await s.cmd('KEYS', '*')) as string[]).filter((k) => !k.startsWith('rl:'));
    expect(keys.sort()).toEqual([aiCapKey(day), aiEventKey(day, 'claude', '/prices'), aiIpDayKey(day, hashKey(normIp('local')))].sort());
    for (const k of (await s.cmd('KEYS', '*')) as string[]) expect(k).not.toMatch(/SecretUA|claude\.ai|chat\/x|127\.0\.0\.1/);
  });

  it('starvation: with the ai_landing cap reached, call_click from the same IP is still counted', async () => {
    const day = utcDay();
    await s.cmd('SET', aiCapKey(day), String(AI_EVENT_DAILY_CAP));
    expect((await post(ai('chatgpt'))).status).toBe(204);
    expect(await s.cmd('GET', aiEventKey(day, 'chatgpt', '/'))).toBeNull();
    for (let i = 0; i < 2; i++) expect((await post(ai('chatgpt'))).status).toBe(204); // AI memo set
    expect((await post(ev('call_click', '/prices'))).status).toBe(204);
    expect(Number(await s.cmd('GET', eventKey(day, 'call_click', '/prices')))).toBe(1);
  });

  it(`starvation: with the ai_landing per-IP day limit (${AI_EVENT_IP_DAILY}) used, call_click from the same IP is still counted`, async () => {
    const day = utcDay();
    await s.cmd('SET', aiIpDayKey(day, hashKey(normIp('local'))), String(AI_EVENT_IP_DAILY));
    expect((await post(ai('gemini'))).status).toBe(429);
    expect(await s.cmd('GET', aiEventKey(day, 'gemini', '/'))).toBeNull();
    expect((await post(ev('call_click'))).status).toBe(204);
    expect(Number(await s.cmd('GET', eventKey(day, 'call_click', '/')))).toBe(1);
    expect(await s.cmd('GET', ipDayKey(day, hashKey(normIp('local'))))).toBe('1');
  });

  it('the conversion cap memo does not block ai_landing (the reverse is the cap starvation test)', async () => {
    const day = utcDay();
    await s.cmd('SET', capKey(day), String(EVENT_DAILY_CAP));
    await post(ev('call_click')); // main memo set
    expect((await post(ai('copilot'))).status).toBe(204);
    expect(Number(await s.cmd('GET', aiEventKey(day, 'copilot', '/')))).toBe(1);
  });

  it.each([
    ['call_click', () => ev('call_click'), ipDayKey, EVENT_IP_DAILY],
    ['ai_landing', () => ai('chatgpt'), aiIpDayKey, AI_EVENT_IP_DAILY],
  ] as const)('%s: after the per-IP day limit is seen, the next request is 429 with no Redis call', async (_t, body, dayKey, limit) => {
    await s.cmd('SET', dayKey(utcDay(), hashKey(normIp('local'))), String(limit));
    expect((await post(body())).status).toBe(429); // script returns 2 -> memo set
    s.setDown(true); // any Redis call now would log ratelimit_unavailable / site_event_unavailable
    try {
      const r = await post(body());
      expect(r.status).toBe(429);
      expect(r.headers.get('retry-after')).toBe('3600');
      const lines = vi.mocked(console.log).mock.calls.map((c) => String(c[0]));
      expect(lines.some((l) => l.includes('unavailable'))).toBe(false);
    } finally {
      s.setDown(false);
    }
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
