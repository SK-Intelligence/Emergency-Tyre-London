// POST /api/track/[id]/end?e=&sig= — the driver ends the job (track-drive only): the position is
// deleted and the session marked ended, so the customer's link shows "finished". Idempotent.
import { site } from '@/lib/config';
import { errName, log } from '@/lib/log';
import { isOriginAllowed } from '@/lib/origin';
import { createDeadline } from '@/lib/deadline';
import { isRequestId } from '@/lib/queue';
import { hit, memoryHit, trackWriteBuckets } from '@/lib/ratelimit';
import { redisConfigured } from '@/lib/redis';
import { verifyTrack } from '@/lib/sign';
import { endSession } from '@/lib/tracking';
import { TooLargeError, clientIp, json, readCapped } from '../../../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };
const H = { 'referrer-policy': 'no-referrer' };

export async function POST(req: Request, ctx: Ctx): Promise<Response> {
  const { id } = await ctx.params;
  if (!isRequestId(id)) return json({ ok: false, error: 'not_found' }, 404, H);
  try {
    await readCapped(req, 256);
  } catch (e) {
    return json({ ok: false, error: e instanceof TooLargeError ? 'too_large' : 'bad_request' }, e instanceof TooLargeError ? 413 : 400, H);
  }
  if (!isOriginAllowed(req.headers, req.url)) return json({ ok: false, error: 'forbidden_origin' }, 403, H);
  const q = new URL(req.url).searchParams;
  if (!verifyTrack('track-drive', id, q.get('e'), q.get('sig'))) return json({ ok: false, error: 'bad_signature' }, 403, H);
  if (!redisConfigured()) return json({ ok: false, error: 'unavailable' }, 503, H);
  const exp = Number(q.get('e'));

  // Per-job and per-IP limits before the script: a cheap per-instance pre-limit, then the shared one.
  const ip = clientIp(req);
  const limited = (retryAfterSec: number) => json({ ok: false, error: 'rate_limited' }, 429, { ...H, 'retry-after': String(retryAfterSec) });
  const pre = memoryHit(trackWriteBuckets('end', ip, id, true));
  if (!pre.ok) return limited(pre.retryAfterSec);
  const rl = await hit(trackWriteBuckets('end', ip, id), createDeadline(site.queue.redisTimeoutMs * 2));
  if (!rl.ok) return limited(rl.retryAfterSec);

  try {
    const endedAt = await endSession(id, exp, Date.now(), AbortSignal.timeout(site.queue.redisTimeoutMs));
    log('track_ended', { requestId: id });
    return json({ ok: true, endedAt }, 200, H);
  } catch (e) {
    log('track_end_unavailable', { err: errName(e) });
    return json({ ok: false, error: 'unavailable' }, 503, H);
  }
}
