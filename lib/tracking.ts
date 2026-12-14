// Live driver tracking: the driver's phone posts its position, the customer's private link reads it.
// Only the LATEST point per job is kept, never a history. One Redis hash per job:
//   trk:{id}  HASH  state ('live' | 'ended'), lat, lng, acc, hdg, spd, ts (device fix time), at (server time)
// Live: TTL 4 h, refreshed on every ping. Ended: the position fields are deleted and only
// state/endedAt remain, until the links themselves expire.
import { z } from 'zod';
import { redisCall } from './redis';
import { TRACK_LINK_TTL_MS } from './sign';

export const TRACK = {
  /** Position TTL, refreshed on each ping. */
  liveTtlSec: 4 * 60 * 60,
  /** The 'ended' marker outlives every link that could still read it. */
  endedTtlSec: TRACK_LINK_TTL_MS / 1000,
  /** Driver page sends at most every 5 s; the server refuses anything faster than this per job. */
  minPingIntervalMs: 2000,
  /** Client cadence (driver sends, customer polls). */
  intervalMs: 5000,
} as const;

/**
 * Generous box: Greater London, the M25 ring and the surrounding counties (Kent and Sussex coasts,
 * Essex, Herts, Beds, Bucks, Berks, Hants edge). Anything outside is a bad fix or not our van.
 */
export const TRACK_BOUNDS = { south: 50.6, north: 52.4, west: -1.9, east: 1.9 } as const;

export const inTrackBounds = (lat: number, lng: number): boolean =>
  lat >= TRACK_BOUNDS.south && lat <= TRACK_BOUNDS.north && lng >= TRACK_BOUNDS.west && lng <= TRACK_BOUNDS.east;

const finite = z.number().finite();
export const pingSchema = z
  .object({
    lat: finite.min(-90).max(90),
    lng: finite.min(-180).max(180),
    accuracy: finite.min(0).max(100_000).nullable().optional(),
    heading: finite.min(0).max(360).nullable().optional(),
    speed: finite.min(0).max(100).nullable().optional(),
    ts: finite.int().min(0),
  })
  .strict();
export type Ping = z.infer<typeof pingSchema>;

export type PingCheck = { ok: true; ping: Ping } | { ok: false; error: 'invalid' | 'out_of_area' };

/** Shape + range check, then the service-area box. */
export function checkPing(input: unknown): PingCheck {
  const r = pingSchema.safeParse(input);
  if (!r.success) return { ok: false, error: 'invalid' };
  if (!inTrackBounds(r.data.lat, r.data.lng)) return { ok: false, error: 'out_of_area' };
  return { ok: true, ping: r.data };
}

export const trackKey = (id: string) => `trk:${id}`;

// KEYS[1]=trk:{id}  ARGV: now, minIntervalMs, ttlSec, lat, lng, acc, hdg, spd, ts
export const PING_SCRIPT = `
local st = redis.call('HGET', KEYS[1], 'state')
if st == 'ended' then return {'ended', 0} end
local now = tonumber(ARGV[1])
local last = tonumber(redis.call('HGET', KEYS[1], 'at') or '0')
if now - last < tonumber(ARGV[2]) then return {'too_soon', tonumber(ARGV[2]) - (now - last)} end
redis.call('HSET', KEYS[1], 'state', 'live', 'lat', ARGV[4], 'lng', ARGV[5], 'acc', ARGV[6], 'hdg', ARGV[7], 'spd', ARGV[8], 'ts', ARGV[9], 'at', ARGV[1])
redis.call('EXPIRE', KEYS[1], tonumber(ARGV[3]))
return {'ok', 0}
`;

// KEYS[1]=trk:{id}  ARGV: now, endedTtlSec. Idempotent: ending twice keeps the first time.
export const END_SCRIPT = `
local st = redis.call('HGET', KEYS[1], 'state')
if st == 'ended' then return redis.call('HGET', KEYS[1], 'endedAt') end
redis.call('DEL', KEYS[1])
redis.call('HSET', KEYS[1], 'state', 'ended', 'endedAt', ARGV[1])
redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2]))
return ARGV[1]
`;

export type PingResult = { kind: 'ok' } | { kind: 'ended' } | { kind: 'too_soon'; retryMs: number };

const opt = (v: number | null | undefined) => (typeof v === 'number' ? String(v) : '');

/** Store the latest position. Throws on Redis error/timeout. */
export async function recordPing(id: string, p: Ping, now: number, signal: AbortSignal): Promise<PingResult> {
  const res = await redisCall(signal, (r) =>
    r.eval<string[], [string, number]>(
      PING_SCRIPT,
      [trackKey(id)],
      [
        String(now),
        String(TRACK.minPingIntervalMs),
        String(TRACK.liveTtlSec),
        String(p.lat),
        String(p.lng),
        opt(p.accuracy),
        opt(p.heading),
        opt(p.speed),
        String(p.ts),
      ],
    ),
  );
  const kind = String(res[0]);
  if (kind === 'ended') return { kind: 'ended' };
  if (kind === 'too_soon') return { kind: 'too_soon', retryMs: Number(res[1]) };
  return { kind: 'ok' };
}

/** Delete the position and mark the session ended. Returns the end time. Throws on Redis error. */
export async function endSession(id: string, now: number, signal: AbortSignal): Promise<number> {
  const res = await redisCall(signal, (r) =>
    r.eval<string[], string>(END_SCRIPT, [trackKey(id)], [String(now), String(TRACK.endedTtlSec)]),
  );
  return Number(res);
}

export type TrackView =
  | { state: 'waiting' }
  | { state: 'ended' }
  | { state: 'live'; lat: number; lng: number; accuracy: number | null; heading: number | null; at: number };

const numOrNull = (v: string | undefined) => (v === undefined || v === '' ? null : Number(v));

/** What the customer's page may see. Throws on Redis error/timeout. */
export async function readSession(id: string, signal: AbortSignal): Promise<TrackView> {
  // automaticDeserialization is off (lib/redis.ts), so HGETALL comes back as the flat [field, value, ...] array.
  const raw = (await redisCall(signal, (r) => r.hgetall(trackKey(id)))) as unknown;
  const h: Record<string, string> = {};
  if (Array.isArray(raw)) for (let i = 0; i + 1 < raw.length; i += 2) h[String(raw[i])] = String(raw[i + 1]);
  if (h.state === 'ended') return { state: 'ended' };
  if (h.state !== 'live') return { state: 'waiting' };
  const lat = Number(h.lat);
  const lng = Number(h.lng);
  const at = Number(h.at);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(at)) return { state: 'waiting' };
  return { state: 'live', lat, lng, accuracy: numOrNull(h.acc), heading: numOrNull(h.hdg), at };
}
