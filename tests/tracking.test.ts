// Live driver tracking: signature scope, ping validation, per-job rate limit, TTL, end-deletes-position, bounds.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as endRoute from '@/app/api/track/[id]/end/route';
import * as pingRoute from '@/app/api/track/[id]/ping/route';
import * as viewRoute from '@/app/api/track/[id]/route';
import { callbackEmail } from '@/lib/delivery/email';
import { distanceText, milesBetween } from '@/lib/distance';
import { newRequestId } from '@/lib/queue';
import { resetMemoryLimiter } from '@/lib/ratelimit';
import { TRACK_LINK_TTL_MS, type TrackAction, isSignedAction, sign, signTrack, trackQuery, verify, verifyTrack } from '@/lib/sign';
import { TRACK, checkPing, endedTtlSec, hashOf, inTrackBounds, readSession, seenKey, trackKey } from '@/lib/tracking';
import { TEST_SECRET, resetEnv } from './helpers/env';
import { type RedisStack, hasRedisServer, testRedis, useRedisEnv } from './helpers/redis-stack';

const ORIGIN = 'http://localhost:3000';
const hdrs = { origin: ORIGIN, host: 'localhost:3000', 'content-type': 'application/json' };
const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const exp = () => Date.now() + TRACK_LINK_TTL_MS;

const PIN = { lat: 51.4613, lng: -0.3037, accuracy: 12, heading: 90, speed: 8.5, ts: 1_765_000_000_000 }; // Richmond

const ping = (id: string, q: string, body: unknown = PIN) =>
  pingRoute.POST(new Request(`${ORIGIN}/api/track/${id}/ping?${q}`, { method: 'POST', headers: hdrs, body: JSON.stringify(body) }), ctx(id));
const end = (id: string, q: string) =>
  endRoute.POST(new Request(`${ORIGIN}/api/track/${id}/end?${q}`, { method: 'POST', headers: hdrs }), ctx(id));
const view = (id: string, q: string) => viewRoute.GET(new Request(`${ORIGIN}/api/track/${id}?${q}`, { headers: hdrs }), ctx(id));
const q = (action: TrackAction, id: string, e = exp()) => trackQuery(action, id, e);

beforeEach(() => {
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  resetMemoryLimiter();
});
afterEach(() => vi.restoreAllMocks());

describe('tracking signatures', () => {
  beforeEach(() => resetEnv({ QUEUE_SIGNING_SECRET: TEST_SECRET }));
  afterAll(() => resetEnv());

  it('drive and view signatures are scoped to their action, job and expiry', () => {
    const a = newRequestId();
    const b = newRequestId();
    const e = exp();
    const drive = signTrack('track-drive', a, e)!;
    const viewSig = signTrack('track-view', a, e)!;
    expect(verifyTrack('track-drive', a, String(e), drive)).toBe(true);
    expect(verifyTrack('track-view', a, String(e), viewSig)).toBe(true);
    expect(verifyTrack('track-drive', a, String(e), viewSig)).toBe(false); // view can never write
    expect(verifyTrack('track-view', a, String(e), drive)).toBe(false);
    expect(verifyTrack('track-drive', b, String(e), drive)).toBe(false); // job A's sig fails for job B
    expect(verifyTrack('track-drive', a, String(e + 1000), drive)).toBe(false); // expiry can't be extended
  });

  it('expired, malformed and missing values fail closed', () => {
    const id = newRequestId();
    const past = Date.now() - 1000;
    expect(verifyTrack('track-drive', id, String(past), signTrack('track-drive', id, past))).toBe(false);
    const e = exp();
    expect(verifyTrack('track-drive', id, 'abc', signTrack('track-drive', id, e))).toBe(false);
    expect(verifyTrack('track-drive', id, null, signTrack('track-drive', id, e))).toBe(false);
    expect(verifyTrack('track-drive', id, String(e), null)).toBe(false);
    delete process.env.QUEUE_SIGNING_SECRET;
    expect(signTrack('track-drive', id, e)).toBeNull();
  });

  it('tracking actions are not queue actions, and queue sigs do not open tracking', () => {
    const id = newRequestId();
    const e = exp();
    expect(isSignedAction('track-drive')).toBe(false);
    expect(isSignedAction('track-view')).toBe(false);
    expect(verify('called', id, signTrack('track-drive', id, e))).toBe(false);
    expect(verifyTrack('track-drive', id, String(e), sign('called', id))).toBe(false);
  });

  it('routes: a view signature cannot ping or end a session; job A drive sig fails for job B (no Redis needed)', async () => {
    const a = newRequestId();
    const b = newRequestId();
    expect((await ping(a, q('track-view', a))).status).toBe(403);
    expect((await end(a, q('track-view', a))).status).toBe(403);
    expect((await ping(b, q('track-drive', a))).status).toBe(403);
    expect((await end(b, q('track-drive', a))).status).toBe(403);
    expect((await view(a, q('track-drive', a))).status).toBe(403); // drive sig is not a view sig either
    expect((await view(b, q('track-view', a))).status).toBe(403);
  });

  it('dispatcher email carries a signed Start live tracking link with the number in the fragment only', () => {
    const id = newRequestId();
    const createdAt = Date.now();
    const { text, html } = callbackEmail({
      requestId: id,
      problem: 'puncture',
      safe: true,
      phoneE164: '+447911123456',
      location: { kind: 'text', text: 'A406' },
      createdAt,
      source: '/',
      position: 1,
      linkBase: 'https://emergency-tyre-london.vercel.app',
    });
    const url = new URL(/Start live tracking: (\S+)/.exec(text)![1]);
    expect(url.pathname).toBe(`/q/${id}/track`);
    expect(url.hash).toBe('#to=447911123456');
    expect(url.searchParams.get('e')).toBe(String(createdAt + TRACK_LINK_TTL_MS));
    expect(verifyTrack('track-drive', id, url.searchParams.get('e'), url.searchParams.get('sig'))).toBe(true);
    expect(html).toContain('Start live tracking');
  });

  it('routes: bad id 404, foreign origin 403, no Redis 503', async () => {
    expect((await ping('../etc', 'e=1&sig=x')).status).toBe(404);
    const id = newRequestId();
    const foreign = await pingRoute.POST(
      new Request(`${ORIGIN}/api/track/${id}/ping?${q('track-drive', id)}`, {
        method: 'POST',
        headers: { ...hdrs, origin: 'https://evil.test' },
        body: JSON.stringify(PIN),
      }),
      ctx(id),
    );
    expect(foreign.status).toBe(403);
    expect((await ping(id, q('track-drive', id))).status).toBe(503);
    const r = await view(id, q('track-view', id));
    expect(r.status).toBe(503);
    expect(r.headers.get('cache-control')).toContain('no-store');
  });
});

describe('ping validation and bounds', () => {
  it('accepts a London fix with optional nulls', () => {
    expect(checkPing(PIN)).toMatchObject({ ok: true });
    expect(checkPing({ lat: 51.5, lng: -0.12, accuracy: null, heading: null, speed: null, ts: 1 })).toMatchObject({ ok: true });
    expect(checkPing({ lat: 51.5, lng: -0.12, ts: 1 })).toMatchObject({ ok: true });
  });

  it('rejects bad shapes and impossible values', () => {
    for (const bad of [
      null,
      'x',
      { ...PIN, lat: '51.5' },
      { ...PIN, lat: 91 },
      { ...PIN, lng: -181 },
      { ...PIN, lat: Number.NaN },
      { ...PIN, heading: 400 },
      { ...PIN, speed: -1 },
      { ...PIN, accuracy: -5 },
      { ...PIN, ts: 1.5 },
      { lat: 51.5, lng: -0.1 },
      { ...PIN, extra: 'field' },
    ])
      expect(checkPing(bad)).toEqual({ ok: false, error: 'invalid' });
  });

  it('bounding box: London, M25 and the home counties in; far away out', () => {
    for (const [lat, lng] of [
      [51.5072, -0.1276], // central London
      [51.7, -0.0], // M25 north (Waltham Cross)
      [51.27, 0.52], // Maidstone, Kent
      [51.13, 1.31], // Dover
      [50.83, -0.14], // Brighton
      [51.45, -0.97], // Reading
      [51.88, 0.9], // Colchester
      [52.13, -0.47], // Bedford
    ])
      expect(inTrackBounds(lat, lng), `${lat},${lng}`).toBe(true);
    for (const [lat, lng] of [
      [53.48, -2.24], // Manchester
      [48.85, 2.35], // Paris
      [0, 0],
      [51.45, -2.59], // Bristol
    ])
      expect(inTrackBounds(lat, lng), `${lat},${lng}`).toBe(false);
    expect(checkPing({ ...PIN, lat: 53.48, lng: -2.24 })).toEqual({ ok: false, error: 'out_of_area' });
  });

  it('straight-line distance text', () => {
    const m = milesBetween({ lat: 51.5072, lng: -0.1276 }, { lat: 51.4613, lng: -0.3037 });
    expect(m).toBeGreaterThan(7.5);
    expect(m).toBeLessThan(8.5);
    expect(distanceText(3.24)).toBe('about 3.2 miles away');
    expect(distanceText(0.05)).toBe('less than 0.1 miles away');
    expect(distanceText(14.6)).toBe('about 15 miles away');
  });
});

describe.skipIf(!hasRedisServer())('tracking — real Redis', () => {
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

  it('waiting before the first ping; live after; only the latest point, TTL 4 h', async () => {
    const id = newRequestId();
    const e = exp();
    expect(await (await view(id, q('track-view', id, e))).json()).toMatchObject({ ok: true, state: 'waiting' });

    expect((await ping(id, q('track-drive', id, e))).status).toBe(200);
    const ttl = Number(await s.cmd('TTL', trackKey(id)));
    expect(ttl).toBeGreaterThan(TRACK.liveTtlSec - 5);
    expect(ttl).toBeLessThanOrEqual(TRACK.liveTtlSec);

    const v = await (await view(id, q('track-view', id, e))).json();
    expect(v).toMatchObject({ ok: true, state: 'live', lat: PIN.lat, lng: PIN.lng, accuracy: 12, heading: 90 });
    expect(Object.keys(v).sort()).toEqual(['accuracy', 'at', 'heading', 'lat', 'lng', 'ok', 'serverNow', 'state', 'ts']);
    expect(v.ts).toBe(PIN.ts);

    // One position hash per job, one point in it (no history list), plus the location-free seen flag.
    expect(((await s.cmd('KEYS', 'trk:*')) as string[]).sort()).toEqual([trackKey(id), seenKey(id)].sort());
    expect(await s.cmd('GET', seenKey(id))).toBe('1');
    expect(await s.cmd('TYPE', trackKey(id))).toBe('hash');
  });

  it('TTL is refreshed on each ping', async () => {
    const id = newRequestId();
    const e = exp();
    await ping(id, q('track-drive', id, e));
    await s.cmd('EXPIRE', trackKey(id), '60');
    await s.cmd('HSET', trackKey(id), 'at', String(Date.now() - 10_000)); // past the min interval
    expect((await ping(id, q('track-drive', id, e), { ...PIN, lat: 51.47 })).status).toBe(200);
    expect(await s.cmd('GET', `evj:${new Date().toISOString().slice(0, 10).replaceAll('-', '')}:tracking`)).toBe('1'); // once per job, not per ping
    expect(Number(await s.cmd('TTL', trackKey(id)))).toBeGreaterThan(TRACK.liveTtlSec - 5);
    expect(await (await view(id, q('track-view', id, e))).json()).toMatchObject({ state: 'live', lat: 51.47 });
  });

  it('rate limit: a second ping inside the min interval is 429 and does not overwrite', async () => {
    const id = newRequestId();
    const e = exp();
    expect((await ping(id, q('track-drive', id, e))).status).toBe(200);
    const r = await ping(id, q('track-drive', id, e), { ...PIN, lat: 51.4 });
    expect(r.status).toBe(429);
    expect(Number(r.headers.get('retry-after'))).toBeGreaterThanOrEqual(1);
    expect(await s.cmd('HGET', trackKey(id), 'lat')).toBe(String(PIN.lat));
  });

  it('invalid and out-of-area pings never reach Redis', async () => {
    const id = newRequestId();
    const e = exp();
    expect((await ping(id, q('track-drive', id, e), { ...PIN, lat: 53.48, lng: -2.24 })).status).toBe(422);
    expect((await ping(id, q('track-drive', id, e), { lat: 'x' })).status).toBe(400);
    expect(await s.cmd('EXISTS', trackKey(id))).toBe(0);
  });

  it('end deletes the position, marks ended, refuses later pings; idempotent', async () => {
    const id = newRequestId();
    const e = exp();
    await ping(id, q('track-drive', id, e));
    const r = await end(id, q('track-drive', id, e));
    expect(r.status).toBe(200);
    const h = (await s.cmd('HGETALL', trackKey(id))) as string[];
    const fields = h.filter((_, i) => i % 2 === 0).sort();
    expect(fields).toEqual(['endedAt', 'state']); // no lat/lng/acc/hdg/spd/ts left
    expect(Number(await s.cmd('TTL', trackKey(id)))).toBeGreaterThan(0);

    expect(await (await view(id, q('track-view', id, e))).json()).toMatchObject({ ok: true, state: 'ended' });
    expect(await (await view(id, q('track-view', id, e))).json()).not.toHaveProperty('lat');
    expect((await ping(id, q('track-drive', id, e))).status).toBe(410);
    expect((await end(id, q('track-drive', id, e))).status).toBe(200);
  });

  it('ended marker lives until 1 h after the link expiry, so no still-valid link can restart the session', async () => {
    const id = newRequestId();
    const e = exp();
    await ping(id, q('track-drive', id, e));
    await end(id, q('track-drive', id, e));
    const ttl = Number(await s.cmd('TTL', trackKey(id)));
    const linkLeftSec = (e - Date.now()) / 1000;
    expect(ttl).toBeGreaterThan(linkLeftSec + 3500);
    expect(ttl).toBeLessThanOrEqual(Math.ceil(linkLeftSec + 3600) + 1);
    expect(endedTtlSec(e, e - 1000)).toBe(3601);
    expect(endedTtlSec(e, e + 3600_000)).toBe(60); // floor
    // Never back to live: pings past the min interval still get 410 and the state stays ended.
    await s.cmd('HSET', trackKey(id), 'at', '0');
    expect((await ping(id, q('track-drive', id, e))).status).toBe(410);
    expect(await s.cmd('HGET', trackKey(id), 'state')).toBe('ended');
    expect(await s.cmd('HGET', trackKey(id), 'lat')).toBeNull();
  });

  it('session cap: a ping more than 3 h after the first one ends the session and deletes the position', async () => {
    const id = newRequestId();
    const e = exp();
    expect((await ping(id, q('track-drive', id, e))).status).toBe(200);
    const started = Number(await s.cmd('HGET', trackKey(id), 'startedAt'));
    expect(started).toBeGreaterThan(Date.now() - 10_000);
    // A later ping keeps the original startedAt.
    await s.cmd('HSET', trackKey(id), 'at', '0');
    expect((await ping(id, q('track-drive', id, e))).status).toBe(200);
    expect(Number(await s.cmd('HGET', trackKey(id), 'startedAt'))).toBe(started);

    await s.cmd('HSET', trackKey(id), 'startedAt', String(Date.now() - TRACK.maxSessionMs - 1000), 'at', '0');
    expect((await ping(id, q('track-drive', id, e))).status).toBe(410);
    const h = (await s.cmd('HGETALL', trackKey(id))) as string[];
    expect(h.filter((_, i) => i % 2 === 0).sort()).toEqual(['endedAt', 'state']);
    expect(Number(await s.cmd('TTL', trackKey(id)))).toBeGreaterThan((e - Date.now()) / 1000);
    expect(await (await view(id, q('track-view', id, e))).json()).toMatchObject({ state: 'ended' });
  });

  it('per-job write limit is charged before the script (end: 20 per 10 min)', async () => {
    const id = newRequestId();
    const e = exp();
    for (let i = 0; i < 20; i++) expect((await end(id, q('track-drive', id, e))).status).toBe(200);
    const r = await end(id, q('track-drive', id, e));
    expect(r.status).toBe(429);
    expect(Number(r.headers.get('retry-after'))).toBeGreaterThan(0);
  });

  it('view limit is per job + IP, with a looser per-job backstop', async () => {
    const { trackViewBuckets, LIMITS } = await import('@/lib/ratelimit');
    const a = trackViewBuckets('1.2.3.4', 'X');
    const b = trackViewBuckets('5.6.7.8', 'X');
    expect(a[0].id).not.toBe(b[0].id); // job+IP differs per viewer
    expect(a[1].id).toBe(b[1].id); // per-job backstop shared
    expect(LIMITS.trackViewId).toBeGreaterThan(LIMITS.trackViewIdIp);
  });

  it('position lapsed without an end after being live -> stale, not waiting; seen flag has the ended TTL', async () => {
    const id = newRequestId();
    const e = exp();
    await ping(id, q('track-drive', id, e));
    const seenTtl = Number(await s.cmd('TTL', seenKey(id)));
    expect(seenTtl).toBeGreaterThan((e - Date.now()) / 1000 + 3500);
    await s.cmd('DEL', trackKey(id)); // what the 4 h live TTL does
    expect(await (await view(id, q('track-view', id, e))).json()).toMatchObject({ ok: true, state: 'stale' });
    expect(await (await view(id, q('track-view', id, e))).json()).not.toHaveProperty('lat');
    // The driver's page carries on after the lapse: same job, not a second start.
    await ping(id, q('track-drive', id, e));
    expect(await s.cmd('GET', `evj:${new Date().toISOString().slice(0, 10).replaceAll('-', '')}:tracking`)).toBe('1');
  });

  it('at/startedAt come from the Redis clock, as integer ms', async () => {
    const id = newRequestId();
    const t0 = Date.now();
    await ping(id, q('track-drive', id));
    const at = (await s.cmd('HGET', trackKey(id), 'at')) as string;
    expect(at).toMatch(/^\d{13}$/);
    expect(Math.abs(Number(at) - t0)).toBeLessThan(5000);
    expect(await s.cmd('HGET', trackKey(id), 'startedAt')).toBe(at);
  });

  it('readSession reads an ended hash; HGETALL is accepted as a flat array or an object', async () => {
    const id = newRequestId();
    await s.cmd('HSET', trackKey(id), 'state', 'ended', 'endedAt', '1');
    expect(await readSession(id, AbortSignal.timeout(2000))).toEqual({ state: 'ended' });
    expect(hashOf(['state', 'live', 'lat', '51.5'])).toEqual({ state: 'live', lat: '51.5' });
    expect(hashOf({ state: 'live', lat: 51.5, acc: null })).toEqual({ state: 'live', lat: '51.5' });
    expect(hashOf(null)).toEqual({});
  });

  it('a view signature cannot change anything in Redis', async () => {
    const id = newRequestId();
    const e = exp();
    await ping(id, q('track-drive', id, e));
    expect((await end(id, q('track-view', id, e))).status).toBe(403);
    expect((await ping(id, q('track-view', id, e))).status).toBe(403);
    expect(await s.cmd('HGET', trackKey(id), 'state')).toBe('live');
  });
});
