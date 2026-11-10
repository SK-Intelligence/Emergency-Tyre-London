// Uptime probe for external monitors and the post-deploy smoke check (ops/smoke-test.sh).
// Always 200 while the function runs: Redis is optional (the callback still goes out without it),
// so its state is reported, not failed on. Returns only the commit and that state, never env values.
import { errName, log } from '@/lib/log';
import { redisCall, redisConfigured } from '@/lib/redis';
import { json } from '../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

const REDIS_TIMEOUT_MS = 1000;
const SHA = /^[0-9a-f]{7,40}$/;

type RedisState = 'up' | 'down' | 'unconfigured';

async function redisState(): Promise<RedisState> {
  if (!redisConfigured()) return 'unconfigured';
  try {
    const pong = await redisCall(AbortSignal.timeout(REDIS_TIMEOUT_MS), (r) => r.ping());
    return pong === 'PONG' ? 'up' : 'down';
  } catch (e) {
    log('health_redis_down', { err: errName(e) });
    return 'down';
  }
}

export async function GET(): Promise<Response> {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA ?? '';
  const version = SHA.test(sha) ? sha : 'local';
  return json({ ok: true, version, redis: await redisState() });
}
