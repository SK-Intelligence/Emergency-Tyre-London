// Live driver tracking: the driver's phone posts its position, the customer's private link reads it.
// Only the LATEST point per job is kept, never a history. One Redis hash per job:
//   trk:{id}  HASH  state ('live' | 'ended'), lat, lng, acc, hdg, spd, ts (device fix time), at (server time),
//                   startedAt (first ping)
//   trk:seen:{id}  '1' once any ping was accepted (same TTL as the ended marker)
// Live: TTL 4 h, refreshed on every ping, and capped at 3 h from the first ping (then auto-ended).
// Ended: the position fields are deleted and only state/endedAt remain until 1 h after the job's
// links expire (link expiry = createdAt + TRACK_LINK_TTL_MS), so an ended session can never be
// restarted by a link that is still valid.
import { z } from 'zod';
import { redisCall } from './redis';

export const TRACK = {
  /** Position TTL, refreshed on each ping. */
  liveTtlSec: 4 * 60 * 60,
  /** Hard cap on one session, from the first ping: past it the server ends the session itself. */
  maxSessionMs: 3 * 60 * 60 * 1000,
  /** The 'ended' marker lives until this long after the links expire. */
  endedGraceMs: 60 * 60 * 1000,
  /** Driver page sends at most every 5 s; the server refuses anything faster than this per job. */
  minPingIntervalMs: 2000,
  /** Client cadence (driver sends, customer polls). */
  intervalMs: 5000,
} as const;

/**
 * Generous box: Greater London, the M25 ring and the surrounding counties (Kent and Sussex coasts,
 * Essex, Herts, Beds, Bucks, Berks, Hants edge), and up through the Midlands past Birmingham and Leicester
 * (owner, 2026-12-29). Anything outside is a bad fix or not our van.
 */
export const TRACK_BOUNDS = { south: 50.6, north: 53, west: -2.4, east: 1.9 } as const;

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
/** Set on every accepted ping, with the ended-marker TTL: "this job was live at some point". */
export const seenKey = (id: string) => `trk:seen:${id}`;

// Server time from Redis itself (one clock for 'at', 'startedAt' and 'endedAt', whatever the
// function instance's clock says). Integer milliseconds, formatted without exponent.
const NOW = `
local tm = redis.call('TIME')
local now = tonumber(tm[1]) * 1000 + math.floor(tonumber(tm[2]) / 1000)
local nowS = string.format('%d', now)
`;

// Shared: delete the position, keep only the ended marker. Needs nowS and ARGV[1]=ended TTL sec.
const END_BODY = `
redis.call('DEL', KEYS[1])
redis.call('HSET', KEYS[1], 'state', 'ended', 'endedAt', nowS)
redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1]))
`;

// KEYS: trk:{id}, trk:seen:{id}
// ARGV: endedTtlSec, minIntervalMs, liveTtlSec, maxSessionMs, lat, lng, acc, hdg, spd, ts
export const PING_SCRIPT = `${NOW}
local st = redis.call('HGET', KEYS[1], 'state')
if st == 'ended' then return {'ended', 0} end
local startedS = redis.call('HGET', KEYS[1], 'startedAt') or nowS
if now - tonumber(startedS) > tonumber(ARGV[4]) then
${END_BODY}
  return {'ended', 0}
end
local last = tonumber(redis.call('HGET', KEYS[1], 'at') or '0')
if now - last < tonumber(ARGV[2]) then return {'too_soon', tonumber(ARGV[2]) - (now - last)} end
redis.call('HSET', KEYS[1], 'state', 'live', 'lat', ARGV[5], 'lng', ARGV[6], 'acc', ARGV[7], 'hdg', ARGV[8], 'spd', ARGV[9], 'ts', ARGV[10], 'at', nowS, 'startedAt', startedS)
redis.call('EXPIRE', KEYS[1], tonumber(ARGV[3]))
local first = redis.call('EXISTS', KEYS[2]) == 0 and 1 or 0
redis.call('SET', KEYS[2], '1', 'EX', tonumber(ARGV[1]))
return {'ok', first}
`;

// KEYS[1]=trk:{id}  ARGV[1]=endedTtlSec. Idempotent: ending twice keeps the first time.
export const END_SCRIPT = `${NOW}
local st = redis.call('HGET', KEYS[1], 'state')
if st == 'ended' then return redis.call('HGET', KEYS[1], 'endedAt') end
${END_BODY}
return nowS
`;

// KEYS: trk:{id}, trk:seen:{id}. Returns {seen (0|1), HGETALL}.
export const READ_SCRIPT = `
return {redis.call('EXISTS', KEYS[2]), redis.call('HGETALL', KEYS[1])}
`;

/**
 * TTL (seconds) for the ended marker and the seen marker: from now until endedGraceMs after the
 * link expiry, i.e. createdAt + TRACK_LINK_TTL_MS + 1 h (never below 60 s). Every link that could
 * still restart or read the session has expired before these markers do.
 */
export const endedTtlSec = (linkExp: number, now: number): number =>
  Math.max(60, Math.ceil((linkExp + TRACK.endedGraceMs - now) / 1000));

/** first: this position started live tracking for the job. */
export type PingResult = { kind: 'ok'; first: boolean } | { kind: 'ended' } | { kind: 'too_soon'; retryMs: number };

const opt = (v: number | null | undefined) => (typeof v === 'number' ? String(v) : '');

/** Store the latest position. Throws on Redis error/timeout. `now` only sizes the marker TTLs. */
export async function recordPing(id: string, p: Ping, linkExp: number, now: number, signal: AbortSignal): Promise<PingResult> {
  const res = await redisCall(signal, (r) =>
    r.eval<string[], [string, number]>(
      PING_SCRIPT,
      [trackKey(id), seenKey(id)],
      [
        String(endedTtlSec(linkExp, now)),
        String(TRACK.minPingIntervalMs),
        String(TRACK.liveTtlSec),
        String(TRACK.maxSessionMs),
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
  return { kind: 'ok', first: Number(res[1]) === 1 };
}

/** Delete the position and mark the session ended. Returns the end time. Throws on Redis error. */
export async function endSession(id: string, linkExp: number, now: number, signal: AbortSignal): Promise<number> {
  const res = await redisCall(signal, (r) =>
    r.eval<string[], string>(END_SCRIPT, [trackKey(id)], [String(endedTtlSec(linkExp, now))]),
  );
  return Number(res);
}

/** 'stale': it was live, but the position has since lapsed (no pings for liveTtlSec) without an end. */
export type TrackView =
  | { state: 'waiting' }
  | { state: 'stale' }
  | { state: 'ended' }
  | { state: 'live'; lat: number; lng: number; accuracy: number | null; heading: number | null; ts: number; at: number };

/** HGETALL as a record, whether it arrives as the flat [field, value, ...] array or as an object. */
export function hashOf(raw: unknown): Record<string, string> {
  const h: Record<string, string> = {};
  if (Array.isArray(raw)) for (let i = 0; i + 1 < raw.length; i += 2) h[String(raw[i])] = String(raw[i + 1]);
  else if (raw && typeof raw === 'object') for (const [k, v] of Object.entries(raw)) if (v != null) h[k] = String(v);
  return h;
}

const numOrNull = (v: string | undefined) => (v === undefined || v === '' ? null : Number(v));

/** What the customer's page may see. Throws on Redis error/timeout. */
export async function readSession(id: string, signal: AbortSignal): Promise<TrackView> {
  const res = (await redisCall(signal, (r) => r.eval<string[], [number, unknown]>(READ_SCRIPT, [trackKey(id), seenKey(id)], []))) as unknown;
  const [seen, raw] = Array.isArray(res) ? res : [0, null];
  const h = hashOf(raw);
  if (h.state === 'ended') return { state: 'ended' };
  if (h.state !== 'live') return { state: Number(seen) === 1 ? 'stale' : 'waiting' };
  const lat = Number(h.lat);
  const lng = Number(h.lng);
  const at = Number(h.at);
  const ts = Number(h.ts);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(at)) return { state: 'waiting' };
  return { state: 'live', lat, lng, accuracy: numOrNull(h.acc), heading: numOrNull(h.hdg), ts: Number.isFinite(ts) ? ts : at, at };
}
