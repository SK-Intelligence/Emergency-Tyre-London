// Upstash Redis (REST) client, optional. Absent env => null => queue off, memory rate limit/idempotency.
// SDK retries are off and every call carries the caller's AbortSignal, so the SDK can never stretch
// the request budget (plan D5). A function-valued signal makes the SDK throw on abort instead of
// silently resolving null.
import { Redis } from '@upstash/redis';
import { withSignal } from './deadline';

export const REDIS_CLIENT_OPTIONS = {
  retry: { retries: 0 },
  automaticDeserialization: false,
  enableTelemetry: false,
  enableAutoPipelining: false,
} as const;

export function redisEnv(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

export const redisConfigured = (): boolean => redisEnv() !== null;

/** A client bound to one signal (construction is cheap: no connection is opened). */
export function getRedis(signal: AbortSignal): Redis | null {
  const env = redisEnv();
  if (!env) return null;
  return new Redis({ ...env, ...REDIS_CLIENT_OPTIONS, signal: () => signal });
}

export class RedisUnavailableError extends Error {
  constructor() {
    super('redis not configured');
    this.name = 'RedisUnavailableError';
  }
}

/** Run fn against Redis under the signal. Throws RedisUnavailableError / TimeoutError / SDK errors. */
export async function redisCall<T>(signal: AbortSignal, fn: (r: Redis) => Promise<T>): Promise<T> {
  const r = getRedis(signal);
  if (!r) throw new RedisUnavailableError();
  return withSignal(fn(r), signal);
}
