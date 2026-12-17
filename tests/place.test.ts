import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as route from '@/app/api/place/route';
import { sharedCacheKey, cleanPlaceField, lookupPlace, nearText, parseUpstream, resetPlaceMemory } from '@/lib/place';
import { LIMITS, resetMemoryLimiter } from '@/lib/ratelimit';
import { locationText } from '@/lib/delivery/alert';
import { resetEnv, TEST_SECRET } from './helpers/env';

const ORIGIN = 'http://localhost:3000';
const UP = { status: 200, result: [{ postcode: 'IG1 4DR', admin_district: 'Redbridge' }] };

function post(body: unknown, headers: Record<string, string> = {}) {
  return route.POST(
    new Request(`${ORIGIN}/api/place`, {
      method: 'POST',
      headers: { origin: ORIGIN, host: 'localhost:3000', 'content-type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}

let fetchMock: ReturnType<typeof vi.fn>;
let logs: string[];

beforeEach(() => {
  resetEnv();
  resetPlaceMemory();
  resetMemoryLimiter();
  fetchMock = vi.fn(async () => new Response(JSON.stringify(UP), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  logs = [];
  vi.spyOn(console, 'log').mockImplementation((s: string) => void logs.push(String(s)));
  vi.spyOn(console, 'error').mockImplementation((s: string) => void logs.push(String(s)));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('lib/place', () => {
  it('allow-lists and caps place fields', () => {
    expect(cleanPlaceField('IG1 4DR')).toBe('IG1 4DR');
    expect(cleanPlaceField("King's Lynn & <b>West</b> Norfolk")).toBe("King's Lynn bWestb Norfolk");
    expect(cleanPlaceField('x'.repeat(80))).toHaveLength(60);
    expect(cleanPlaceField('<>')).toBeNull();
    expect(cleanPlaceField(42)).toBeNull();
  });

  it('parses the upstream shape, null when nothing is near', () => {
    expect(parseUpstream(UP)).toEqual({ postcode: 'IG1 4DR', area: 'Redbridge' });
    expect(parseUpstream({ status: 200, result: null })).toBeNull();
    expect(parseUpstream({ result: [{ postcode: '<>' }] })).toBeNull();
  });

  it('rounds to 4 dp for the upstream URL and the cache key, and caches', async () => {
    const r1 = await lookupPlace(51.559123, 0.071144);
    expect(r1).toEqual({ place: { postcode: 'IG1 4DR', area: 'Redbridge' }, outcome: 'found' });
    expect(String(fetchMock.mock.calls[0][0])).toBe('https://api.postcodes.io/postcodes?lon=0.0711&lat=51.5591&radius=2000&limit=1');
    const r2 = await lookupPlace(51.55914, 0.07112);
    expect(r2.outcome).toBe('hit');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('uses opaque Redis keys with an existing signing secret and skips Redis without one', () => {
    const point = '51.5591,0.0711';
    expect(sharedCacheKey(point)).toBeNull();
    resetEnv({ QUEUE_SIGNING_SECRET: TEST_SECRET });
    const key = sharedCacheKey(point);
    expect(key).toMatch(/^place:v2:[A-Za-z0-9_-]{43}$/);
    expect(key).not.toContain('51.5591');
    expect(sharedCacheKey(point)).toBe(key);
    expect(sharedCacheKey('51.5592,0.0711')).not.toBe(key);
  });

  it('upstream errors and timeouts resolve to null and are not cached', async () => {
    fetchMock.mockResolvedValueOnce(new Response('x', { status: 500 }));
    expect(await lookupPlace(51.5, -0.1)).toEqual({ place: null, outcome: 'upstream_error' });
    fetchMock.mockRejectedValueOnce(Object.assign(new Error('t'), { name: 'TimeoutError' }));
    expect(await lookupPlace(51.5, -0.1)).toEqual({ place: null, outcome: 'timeout' });
    expect((await lookupPlace(51.5, -0.1)).outcome).toBe('found');
  });

  it('nearText is cache-only (never calls the upstream on the callback path)', async () => {
    expect(await nearText(51.5591, 0.0711)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
    await lookupPlace(51.5591, 0.0711);
    expect(await nearText(51.5591, 0.0711)).toBe('IG1 4DR, Redbridge');
    expect(await nearText(40.7, -74)).toBeNull();
  });
});

describe('POST /api/place', () => {
  it('returns the postcode and area with no-store', async () => {
    const res = await post({ lat: 51.5591, lng: 0.0711 });
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toContain('no-store');
    expect(await res.json()).toEqual({ postcode: 'IG1 4DR', area: 'Redbridge' });
  });

  it('returns {postcode:null} when nothing is near or the upstream fails', async () => {
    fetchMock.mockResolvedValueOnce(new Response('x', { status: 502 }));
    expect(await (await post({ lat: 51.5, lng: -0.1 })).json()).toEqual({ postcode: null });
  });

  it.each([
    [{ lat: 40.7, lng: -74 }],
    [{ lat: 51.5 }],
    [{ lat: 'NaN', lng: 0 }],
    [{ lat: 51.5, lng: 0, extra: 1 }],
    ['not json'],
  ])('rejects %j with 400', async (body) => {
    expect((await post(body)).status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refuses a foreign origin and oversized bodies', async () => {
    expect((await post({ lat: 51.5, lng: 0 }, { origin: 'https://evil.test' })).status).toBe(403);
    expect((await post('x'.repeat(600))).status).toBe(413);
  });

  it(`rate-limits at ${LIMITS.placeIp} per IP per 10 min with Retry-After`, async () => {
    for (let i = 0; i < LIMITS.placeIp; i++) expect((await post({ lat: 51.5, lng: 0 })).status).toBe(200);
    const res = await post({ lat: 51.5, lng: 0 });
    expect(res.status).toBe(429);
    expect(Number(res.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('never logs coordinates', async () => {
    await post({ lat: 51.559123, lng: 0.071144 });
    fetchMock.mockRejectedValueOnce(new Error('boom'));
    await post({ lat: 51.42, lng: -0.31 });
    await post({ lat: 40.7, lng: -74 });
    expect(logs.length).toBeGreaterThan(0);
    for (const l of logs) expect(l).not.toMatch(/51\.5|0\.071|51\.42|0\.31|40\.7|74/);
  });
});

describe('dispatch alert location text', () => {
  it('adds accuracy and the nearest postcode to the maps link', () => {
    const loc = { kind: 'geo' as const, lat: 51.559123, lng: 0.071144, accuracy: 18 };
    expect(locationText(loc, 'IG1 4DR, Redbridge')).toBe('https://maps.google.com/?q=51.55912,0.07114 (±20 m, near IG1 4DR, Redbridge)');
    expect(locationText({ kind: 'geo', lat: 51.5, lng: -0.1 })).toBe('https://maps.google.com/?q=51.50000,-0.10000');
    expect(locationText({ kind: 'geo', lat: 51.5, lng: -0.1 }, 'IG1 4DR')).toBe('https://maps.google.com/?q=51.50000,-0.10000 (near IG1 4DR)');
  });
});
