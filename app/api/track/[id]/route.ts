// GET /api/track/[id]?e=&sig= — the customer's live view (track-view signature: read only).
// Returns the latest point or the session state; never any history. no-store, no-referrer.
import { site } from '@/lib/config';
import { createDeadline, stepSignal } from '@/lib/deadline';
import { errName, log } from '@/lib/log';
import { isRequestId } from '@/lib/queue';
import { hit, trackViewBuckets } from '@/lib/ratelimit';
import { redisConfigured } from '@/lib/redis';
import { verifyTrack } from '@/lib/sign';
import { readSession } from '@/lib/tracking';
import { clientIp, json } from '../../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };
const H = { 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex, nofollow' };

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const { id } = await ctx.params;
  if (!isRequestId(id)) return json({ ok: false, error: 'not_found' }, 404, H);
  const q = new URL(req.url).searchParams;
  if (!verifyTrack('track-view', id, q.get('e'), q.get('sig'))) return json({ ok: false, error: 'expired' }, 403, H);
  if (!redisConfigured()) return json({ ok: false, error: 'unavailable' }, 503, H);

  const deadline = createDeadline(site.queue.redisTimeoutMs * 2);
  const rl = await hit(trackViewBuckets(clientIp(req), id), deadline);
  if (!rl.ok) return json({ ok: false, error: 'rate_limited' }, 429, { ...H, 'retry-after': String(rl.retryAfterSec) });

  try {
    const v = await readSession(id, stepSignal(deadline, site.queue.redisTimeoutMs));
    return json({ ok: true, serverNow: Date.now(), ...v }, 200, H);
  } catch (e) {
    log('track_view_unavailable', { err: errName(e) });
    return json({ ok: false, error: 'unavailable' }, 503, H);
  }
}
