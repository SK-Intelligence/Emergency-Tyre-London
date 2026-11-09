// GET /api/queue/[requestId] — the customer's own status + position only (plan §5 Lane C).
import type { QueueStatusResponse } from '@/lib/callback-contract';
import { site } from '@/lib/config';
import { createDeadline, stepSignal } from '@/lib/deadline';
import { errName, log } from '@/lib/log';
import { getStatus, isRequestId } from '@/lib/queue';
import { hit, pollBuckets } from '@/lib/ratelimit';
import { redisConfigured } from '@/lib/redis';
import { clientIp, json } from '../../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ requestId: string }> };

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const { requestId } = await ctx.params;
  // Format check before any Redis call (no enumeration of arbitrary keys).
  if (!isRequestId(requestId)) return json({ ok: false, error: 'bad_id' }, 400);
  if (!redisConfigured()) return json({ ok: false, error: 'queue_unavailable' }, 503);

  const deadline = createDeadline(site.queue.redisTimeoutMs * 2);
  const rl = await hit(pollBuckets(clientIp(req), requestId), deadline);
  if (!rl.ok) return json({ ok: false, error: 'rate_limited' }, 429, { 'retry-after': String(rl.retryAfterSec) });

  try {
    const now = Date.now();
    const s = await getStatus(requestId, now, stepSignal(deadline, site.queue.redisTimeoutMs));
    const body: QueueStatusResponse = { status: s.status, position: s.position, serverNow: Date.now() };
    return json(body);
  } catch (e) {
    log('queue_poll_unavailable', { err: errName(e) });
    return json({ ok: false, error: 'queue_unavailable' }, 503);
  }
}
