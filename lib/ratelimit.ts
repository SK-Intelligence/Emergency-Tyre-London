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
  pollId: 120,
  pollIp: 600,
} as const;

export type Bucket = { name: string; id: string; limit: number };
export type RateResult = { ok: true } | { ok: false; retryAfterSec: number };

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

/** POST /api/callback: IP ceiling 20 + IP+phone 3 per 10 min (CGNAT-safe). */
export const callbackBuckets = (ip: string, phoneE164: string): Bucket[] => [
  { name: 'cb_ip', id: hashKey(ip), limit: LIMITS.callbackIp },
  { name: 'cb_ipph', id: hashKey(ip, phoneE164), limit: LIMITS.callbackIpPhone },
];

/** Queue polling: keyed by requestId (120) + loose per-IP ceiling (600). */
export const pollBuckets = (ip: string, requestId: string): Bucket[] => [
  { name: 'poll_id', id: hashKey(requestId), limit: LIMITS.pollId },
  { name: 'poll_ip', id: hashKey(ip), limit: LIMITS.pollIp },
];
