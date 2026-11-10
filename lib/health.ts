// State behind /api/health. The Redis state is cached for 30 s per instance (the in-flight ping is
// shared too), so an uptime monitor polling every minute, or anyone hammering the URL, costs at
// most one Upstash PING per instance per 30 s.
import { errName, log } from './log';
import { redisCall, redisConfigured } from './redis';

export type RedisState = 'up' | 'down' | 'unconfigured';

export const REDIS_PING_TIMEOUT_MS = 1000;
export const REDIS_STATE_TTL_MS = 30_000;
const SHA = /^[0-9a-f]{7,40}$/;

let cached: { at: number; state: Promise<RedisState> } | null = null;

async function ping(): Promise<RedisState> {
  try {
    const pong = await redisCall(AbortSignal.timeout(REDIS_PING_TIMEOUT_MS), (r) => r.ping());
    return pong === 'PONG' ? 'up' : 'down';
  } catch (e) {
    log('health_redis_down', { err: errName(e) });
    return 'down';
  }
}

export function redisState(now = Date.now()): Promise<RedisState> {
  if (!redisConfigured()) return Promise.resolve('unconfigured');
  if (!cached || now - cached.at >= REDIS_STATE_TTL_MS) cached = { at: now, state: ping() };
  return cached.state;
}

/** Test seam: forget the cached Redis state. */
export function resetHealthCache(): void {
  cached = null;
}

/**
 * The deployed commit. APP_COMMIT_SHA is inlined at build time (next.config.ts `env`; deploy.yml
 * builds with the gate-checked SHA), because CLI deploys carry no VERCEL_GIT_COMMIT_SHA. Anything
 * that is not commit-shaped reads as 'local'.
 */
export function appVersion(): string {
  const sha = process.env.APP_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA || '';
  return SHA.test(sha) ? sha : 'local';
}
