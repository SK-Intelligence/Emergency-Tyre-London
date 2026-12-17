// Nearest-postcode lookup for a shared pin (postcodes.io, server-side only, so the customer's IP
// never reaches the third party). Fixed upstream host; the URL is built from validated numbers.
// Cached 7 days in Redis (when configured) and per instance in memory. Never logs coordinates.
import { createHmac } from 'node:crypto';
import { z } from 'zod';
import { errName, log } from './log';
import { redisCall, redisConfigured } from './redis';
import type { Place } from './share-location';
import { signingSecret } from './sign';

export type { Place } from './share-location';

export const UPSTREAM = 'https://api.postcodes.io';
export const UPSTREAM_TIMEOUT_MS = 2000;
export const CACHE_TTL_SEC = 7 * 24 * 3600;
const REDIS_TIMEOUT_MS = 300;

/** UK bounding box (incl. Northern Ireland, Scilly, Shetland). */
export const UK_BBOX = { latMin: 49.8, latMax: 60.9, lngMin: -8.7, lngMax: 1.8 } as const;

export const placeQuerySchema = z
  .object({
    lat: z.coerce.number().finite().min(UK_BBOX.latMin).max(UK_BBOX.latMax),
    lng: z.coerce.number().finite().min(UK_BBOX.lngMin).max(UK_BBOX.lngMax),
  })
  .strict();

/** 4 dp (~11 m) for the lookup and the cache key: the upstream only resolves to a postcode centroid. */
export const round4 = (v: number): string => v.toFixed(4);
const pointKey = (lat: number, lng: number): string => `${round4(lat)},${round4(lng)}`;

/** Redis uses an opaque key so it never stores the rounded point itself. */
export function sharedCacheKey(point: string, secret = signingSecret()): string | null {
  if (!secret) return null;
  const digest = createHmac('sha256', secret).update(`place-cache:${point}`).digest('base64url');
  return `place:v2:${digest}`;
}

/** Allow-list [A-Za-z0-9 ,.'-], collapsed and capped at 60. Empty -> null. */
export function cleanPlaceField(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[^A-Za-z0-9 ,.'-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
  return s || null;
}

/** postcodes.io reverse response -> Place | null. */
export function parseUpstream(body: unknown): Place | null {
  const first = (body as { result?: unknown })?.result;
  const r = Array.isArray(first) ? first[0] : null;
  if (!r || typeof r !== 'object') return null;
  const postcode = cleanPlaceField((r as { postcode?: unknown }).postcode);
  if (!postcode) return null;
  return { postcode, area: cleanPlaceField((r as { admin_district?: unknown }).admin_district) };
}

// Per-instance memory cache (small, LRU-ish by insertion order).
const MEM_MAX = 500;
const mem = new Map<string, { v: Place | null; exp: number }>();
export const resetPlaceMemory = (): void => mem.clear();

function memGet(k: string, now: number): Place | null | undefined {
  const e = mem.get(k);
  if (!e) return undefined;
  if (e.exp <= now) {
    mem.delete(k);
    return undefined;
  }
  return e.v;
}
function memSet(k: string, v: Place | null, now: number): void {
  if (mem.size >= MEM_MAX) mem.delete(mem.keys().next().value!);
  mem.set(k, { v, exp: now + CACHE_TTL_SEC * 1000 });
}

const encode = (v: Place | null) => JSON.stringify(v ?? { postcode: null });
function decode(s: unknown): Place | null | undefined {
  if (typeof s !== 'string') return undefined;
  try {
    const o = JSON.parse(s) as { postcode?: unknown; area?: unknown };
    if (o.postcode === null) return null;
    const postcode = cleanPlaceField(o.postcode);
    return postcode ? { postcode, area: cleanPlaceField(o.area) } : undefined;
  } catch {
    return undefined;
  }
}

/** Cache only (memory, then Redis). undefined = not cached. Never throws. */
export async function cachedPlace(lat: number, lng: number, now = Date.now()): Promise<Place | null | undefined> {
  const k = pointKey(lat, lng);
  const m = memGet(k, now);
  if (m !== undefined) return m;
  const sharedKey = sharedCacheKey(k);
  if (!sharedKey || !redisConfigured()) return undefined;
  try {
    const v = decode(await redisCall(AbortSignal.timeout(REDIS_TIMEOUT_MS), (r) => r.get<string>(sharedKey)));
    if (v !== undefined) memSet(k, v, now);
    return v;
  } catch (e) {
    log('place_cache_unavailable', { err: errName(e) });
    return undefined;
  }
}

export type LookupOutcome = 'hit' | 'found' | 'none' | 'upstream_error' | 'timeout';

/** Cached lookup; upstream failures resolve to null (never cached). */
export async function lookupPlace(
  lat: number,
  lng: number,
  fetchImpl: typeof fetch = fetch,
): Promise<{ place: Place | null; outcome: LookupOutcome }> {
  const cached = await cachedPlace(lat, lng);
  if (cached !== undefined) return { place: cached, outcome: 'hit' };

  const url = `${UPSTREAM}/postcodes?lon=${round4(lng)}&lat=${round4(lat)}&radius=2000&limit=1`;
  let place: Place | null;
  try {
    const res = await fetchImpl(url, {
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      headers: { accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return { place: null, outcome: 'upstream_error' };
    place = parseUpstream(await res.json());
  } catch (e) {
    const name = errName(e);
    return { place: null, outcome: name === 'TimeoutError' || name === 'AbortError' ? 'timeout' : 'upstream_error' };
  }

  const k = pointKey(lat, lng);
  memSet(k, place, Date.now());
  const sharedKey = sharedCacheKey(k);
  if (sharedKey && redisConfigured()) {
    try {
      await redisCall(AbortSignal.timeout(REDIS_TIMEOUT_MS), (r) => r.set(sharedKey, encode(place), { ex: CACHE_TTL_SEC }));
    } catch (e) {
      log('place_cache_unavailable', { err: errName(e) });
    }
  }
  return { place, outcome: place ? 'found' : 'none' };
}

/**
 * "IG1 4DR, Redbridge" for the dispatch alert, or null. Cache only (the chat's card looked it up
 * moments earlier), so the callback path never waits on the upstream. Without the shared cache,
 * a callback served by a different instance can omit the postcode hint. Never throws.
 */
export async function nearText(lat: number, lng: number): Promise<string | null> {
  if (!placeQuerySchema.safeParse({ lat, lng }).success) return null;
  try {
    const place = await cachedPlace(lat, lng);
    return place ? [place.postcode, place.area].filter(Boolean).join(', ') : null;
  } catch {
    return null;
  }
}
