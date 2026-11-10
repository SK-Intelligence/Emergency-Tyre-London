// Uptime probe for external monitors and the post-deploy smoke check (ops/smoke-test.sh).
// Always 200 while the function runs: Redis is optional (the callback still goes out without it),
// so its state is reported, not failed on. Returns only the commit and that state, never env values.
import { appVersion, redisState } from '@/lib/health';
import { json } from '../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  return json({ ok: true, version: appVersion(), redis: await redisState() });
}
