// POST /api/queue/[requestId]/self — customer self-removal (Call now beacon / Cancel link / no-JS form).
// Authorised by the unguessable requestId alone; idempotent.
import { site } from '@/lib/config';
import { createDeadline, stepSignal } from '@/lib/deadline';
import { errName, log } from '@/lib/log';
import { isOriginAllowed } from '@/lib/origin';
import { isRequestId, mark } from '@/lib/queue';
import { hit, pollBuckets } from '@/lib/ratelimit';
import { redisConfigured } from '@/lib/redis';
import { TooLargeError, clientIp, isForm, json, readCapped, seeOther } from '../../../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ requestId: string }> };

function parseReason(raw: string, form: boolean): 'called_us' | 'cancel' {
  let r: unknown;
  if (form) r = new URLSearchParams(raw).get('reason');
  else {
    try {
      r = (JSON.parse(raw) as { reason?: unknown })?.reason; // sendBeacon may send text/plain JSON
    } catch {
      r = null;
    }
  }
  return r === 'called_us' ? 'called_us' : 'cancel';
}

export async function POST(req: Request, ctx: Ctx): Promise<Response> {
  const { requestId } = await ctx.params;
  if (!isRequestId(requestId)) return json({ ok: false, error: 'bad_id' }, 400);
  const form = isForm(req);
  let raw: string;
  try {
    raw = await readCapped(req, 1024);
  } catch (e) {
    return json({ ok: false, error: e instanceof TooLargeError ? 'too_large' : 'bad_request' }, e instanceof TooLargeError ? 413 : 400);
  }
  if (!isOriginAllowed(req.headers, req.url)) return json({ ok: false, error: 'forbidden_origin' }, 403);
  const reason = parseReason(raw, form);
  const done = (ok: boolean) =>
    seeOther(`/call-me-back/sent?state=${ok ? 'cancelled' : 'cancel_failed'}`);

  if (!redisConfigured()) return form ? done(false) : json({ ok: false, error: 'queue_unavailable' }, 503);

  const deadline = createDeadline(site.queue.redisTimeoutMs * 2);
  const rl = await hit(pollBuckets(clientIp(req), requestId), deadline);
  if (!rl.ok) return form ? done(false) : json({ ok: false, error: 'rate_limited' }, 429, { 'retry-after': String(rl.retryAfterSec) });

  try {
    // An explicit cancel counts at any age. Tapping Call now only leaves the queue while they are still waiting in it.
    const r = await mark(requestId, 'cancelled', 'customer', Date.now(), stepSignal(deadline, site.queue.redisTimeoutMs), reason === 'called_us');
    log('queue_self_removed', { requestId, reason, changed: r.changed, status: r.status });
    // Already marked as called: the job is live, so don't tell them it's cancelled.
    return form ? done(r.status !== 'called') : json({ ok: true, status: r.status });
  } catch (e) {
    log('queue_self_unavailable', { err: errName(e) });
    return form ? done(false) : json({ ok: false, error: 'queue_unavailable' }, 503);
  }
}
