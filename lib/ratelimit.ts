// Fixed-window rate limits (plan D4). Redis (one script call for all keys) when configured, else
// per-instance memory. A Redis error/timeout falls back to memory for that request and logs
// `ratelimit_unavailable` — an Upstash outage must never block a callback.
import { createHash } from 'node:crypto';
import { site } from './config';
import { type Deadline, stepSignal } from './deadline';
import { errName, log } from './log';
import { redisCall, redisConfigured } from './redis';

export const WINDOW_SEC = 600;
export const LIMITS = {
  callbackIp: 20,
  callbackIpPhone: 3,
  /** Same phone from any IP (stops paging-flood of one victim number via rotating IPs). */
  callbackPhone: 3,
  pollId: 120,
  pollIp: 3000,
  /** POST /api/event: beacons per hashed IP per 10 min window (also the per-instance pre-limit). */
  eventIp: 20,
  /** POST /api/event: per hashed IP per UTC day (enforced inside the event Lua script). */
  eventIpDay: 200,
  /** POST /api/event ai_landing: its own per-IP 10 min bucket, so AI landings never eat the click budget. */
  aiEventIp: 5,
  /** POST /api/event ai_landing: its own per-IP UTC-day limit (enforced inside the event Lua script). */
  aiEventIpDay: 20,
  /** GET /api/track/[id]: one viewer polls every 5 s (120 / 10 min); keyed by job + IP. */
  trackViewIdIp: 200,
  /** GET /api/track/[id]: looser per-job backstop across all viewers. */
  trackViewId: 1000,
  /** POST /api/track/[id]/ping: the driver sends every 5 s (120 / 10 min). */
  trackPingId: 200,
  trackPingIp: 600,
  /** POST /api/track/[id]/end. */
  trackEndId: 20,
  trackEndIp: 60,
  /** POST /api/place: nearest-postcode lookups per hashed IP per 10 min. */
  placeIp: 20,
  /** POST /api/place: global ceiling per 10 min (protects the free upstream). */
  placeAll: 2000,
} as const;

export type Bucket = { name: string; id: string; limit: number };
export type RateResult = { ok: true } | { ok: false; retryAfterSec: number };

/**
 * Normalise an IP for bucketing: IPv6 -> its /64 prefix (one subscriber usually owns a whole /64),
 * IPv4-mapped IPv6 -> IPv4, zone ids stripped. Anything unparseable is returned trimmed.
 */
export function normIp(raw: string): string {
  let ip = raw.trim().toLowerCase().replace(/^\[|\]$/g, '');
  const zone = ip.indexOf('%');
  if (zone >= 0) ip = ip.slice(0, zone);
  const mapped = ip.match(/^(?:0*:)*:?ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (mapped) return mapped[1];
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.split('::');
  if (ip.split('::').length > 2) return ip;
  const h = head ? head.split(':') : [];
  const t = tail !== undefined ? (tail ? tail.split(':') : []) : [];
  const groups = tail !== undefined ? [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t] : h;
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return ip;
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

/** Salted SHA-256 so raw IPs/phones never become Redis keys. */
export function hashKey(...parts: string[]): string {
  return createHash('sha256')
    .update(`${process.env.IP_HASH_SALT ?? ''}|${parts.join('|')}`)
    .digest('base64url')
    .slice(0, 22);
}

// KEYS = bucket keys, ARGV[1] = window sec. Returns flat {count, ttl, count, ttl, ...}.
export const RATE_SCRIPT = `
local out = {}
for i, k in ipairs(KEYS) do
  local c = redis.call('INCR', k)
  if c == 1 then redis.call('EXPIRE', k, tonumber(ARGV[1])) end
  local t = redis.call('TTL', k)
  if t < 0 then redis.call('EXPIRE', k, tonumber(ARGV[1])); t = tonumber(ARGV[1]) end
  out[#out + 1] = c
  out[#out + 1] = t
end
return out
`;

const mem = new Map<string, { count: number; resetAt: number }>();

export function resetMemoryLimiter(): void {
  mem.clear();
}

function memHit(buckets: Bucket[], windowSec: number, now: number): RateResult {
  if (mem.size > 10_000) for (const [k, v] of mem) if (v.resetAt <= now) mem.delete(k);
  let retry = 0;
  for (const b of buckets) {
    const key = `${b.name}:${b.id}`;
    let e = mem.get(key);
    if (!e || e.resetAt <= now) {
      e = { count: 0, resetAt: now + windowSec * 1000 };
      mem.set(key, e);
    }
    e.count++;
    if (e.count > b.limit) retry = Math.max(retry, Math.ceil((e.resetAt - now) / 1000));
  }
  return retry > 0 ? { ok: false, retryAfterSec: retry } : { ok: true };
}

export async function hit(buckets: Bucket[], deadline: Deadline, now: number = Date.now()): Promise<RateResult> {
  if (redisConfigured()) {
    try {
      const res = await redisCall(stepSignal(deadline, site.queue.redisTimeoutMs), (r) =>
        r.eval<string[], number[]>(
          RATE_SCRIPT,
          buckets.map((b) => `rl:${b.name}:${b.id}`),
          [String(WINDOW_SEC)],
        ),
      );
      let retry = 0;
      buckets.forEach((b, i) => {
        const count = Number(res[i * 2]);
        const ttl = Number(res[i * 2 + 1]);
        if (count > b.limit) retry = Math.max(retry, ttl > 0 ? ttl : WINDOW_SEC);
      });
      return retry > 0 ? { ok: false, retryAfterSec: retry } : { ok: true };
    } catch (e) {
      log('ratelimit_unavailable', { err: errName(e) });
    }
  }
  return memHit(buckets, WINDOW_SEC, now);
}

/** POST /api/callback, charged BEFORE the idempotency claim: IP ceiling 20 / 10 min (CGNAT-safe). */
export const callbackIpBuckets = (ip: string): Bucket[] => [
  { name: 'cb_ip', id: hashKey(normIp(ip)), limit: LIMITS.callbackIp },
];

/** POST /api/callback, after the claim: IP+phone 3 and phone-from-any-IP 3 per 10 min. */
export const callbackPhoneBuckets = (ip: string, phoneE164: string): Bucket[] => [
  { name: 'cb_ipph', id: hashKey(normIp(ip), phoneE164), limit: LIMITS.callbackIpPhone },
  { name: 'cb_ph', id: hashKey(phoneE164), limit: LIMITS.callbackPhone },
];

/** Global paging circuit breaker bucket (not a 429: over it, delivery drops to email only). */
export const pagingCircuitBuckets = (): Bucket[] => [
  { name: 'cb_all', id: 'global', limit: site.queue.pagingCircuitPer10Min },
];

/** Queue polling: keyed by requestId (120) + loose per-IP ceiling (3000, CGNAT-safe). */
export const pollBuckets = (ip: string, requestId: string): Bucket[] => [
  { name: 'poll_id', id: hashKey(requestId), limit: LIMITS.pollId },
  { name: 'poll_ip', id: hashKey(normIp(ip)), limit: LIMITS.pollIp },
];

/** Live-tracking reads: job + IP, a looser per-job backstop, and the per-IP ceiling shared with queue polling. */
export const trackViewBuckets = (ip: string, id: string): Bucket[] => [
  { name: 'trk_view_ip', id: hashKey(id, normIp(ip)), limit: LIMITS.trackViewIdIp },
  { name: 'trk_view', id: hashKey(id), limit: LIMITS.trackViewId },
  { name: 'poll_ip', id: hashKey(normIp(ip)), limit: LIMITS.pollIp },
];

/** Live-tracking writes, charged before the Lua call. `pre` = the per-instance memory pre-limit names. */
export const trackWriteBuckets = (kind: 'ping' | 'end', ip: string, id: string, pre = false): Bucket[] => {
  const p = pre ? 'pre_' : '';
  return kind === 'ping'
    ? [
        { name: `${p}trk_ping`, id: hashKey(id), limit: LIMITS.trackPingId },
        { name: `${p}trk_ping_ip`, id: hashKey(normIp(ip)), limit: LIMITS.trackPingIp },
      ]
    : [
        { name: `${p}trk_end`, id: hashKey(id), limit: LIMITS.trackEndId },
        { name: `${p}trk_end_ip`, id: hashKey(normIp(ip)), limit: LIMITS.trackEndIp },
      ];
};

/** Per-instance memory check only (no Redis call): the cheap pre-limit in front of /api/event. */
export function memoryHit(buckets: Bucket[], now: number = Date.now()): RateResult {
  return memHit(buckets, WINDOW_SEC, now);
}

/** POST /api/event: per-IP ceiling (the key is a salted hash; no raw IP is stored). */
export const eventBuckets = (ip: string): Bucket[] => [
  { name: 'ev_ip', id: hashKey(normIp(ip)), limit: LIMITS.eventIp },
];

/** Same ceiling under a different name, so the memory pre-limit never double-counts the memory fallback of hit(). */
export const eventPreBuckets = (ip: string): Bucket[] => [
  { name: 'ev_pre', id: hashKey(normIp(ip)), limit: LIMITS.eventIp },
];

/** POST /api/event ai_landing: separate per-IP bucket (plan L3.2), so it can never starve call_click. */
export const aiEventBuckets = (ip: string): Bucket[] => [
  { name: 'ev_ai_ip', id: hashKey(normIp(ip)), limit: LIMITS.aiEventIp },
];

/** ai_landing memory pre-limit, separate from ev_pre. */
export const aiEventPreBuckets = (ip: string): Bucket[] => [
  { name: 'ev_ai_pre', id: hashKey(normIp(ip)), limit: LIMITS.aiEventIp },
];

/** POST /api/place: per-IP 20 / 10 min plus a global ceiling. */
export const placeBuckets = (ip: string): Bucket[] => [
  { name: 'place_ip', id: hashKey(normIp(ip)), limit: LIMITS.placeIp },
  { name: 'place_all', id: 'global', limit: LIMITS.placeAll },
];
