// Signed dispatcher links (plan §5 Lane C).
//   GET  ?sig=  -> verify only, 303 to the noindex confirm page (email scanners prefetch GETs).
//   POST (sig)  -> mark called / cancelled; idempotent.
//   POST done   -> job finished (from open or called): one WhatsApp review request to the customer.
import { site } from '@/lib/config';
import { errName, log } from '@/lib/log';
import { isOriginAllowed } from '@/lib/origin';
import { isRequestId, mark } from '@/lib/queue';
import { redisConfigured } from '@/lib/redis';
import { completeJob } from '@/lib/review';
import { isSignedAction, verify } from '@/lib/sign';
import { TooLargeError, isForm, json, readCapped, seeOther } from '../../../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ requestId: string; action: string }> };
const NO_REFERRER = { 'referrer-policy': 'no-referrer' };

const confirmPath = (id: string, action: string, sig: string) =>
  `/q/${id}/${action}?sig=${encodeURIComponent(sig)}`;

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const { requestId, action } = await ctx.params;
  if (!isRequestId(requestId) || !isSignedAction(action)) return json({ ok: false, error: 'not_found' }, 404, NO_REFERRER);
  const sig = new URL(req.url).searchParams.get('sig');
  if (!verify(action, requestId, sig)) return json({ ok: false, error: 'bad_signature' }, 403, NO_REFERRER);
  return seeOther(confirmPath(requestId, action, sig!), NO_REFERRER);
}

export async function POST(req: Request, ctx: Ctx): Promise<Response> {
  const { requestId, action } = await ctx.params;
  if (!isRequestId(requestId) || !isSignedAction(action)) return json({ ok: false, error: 'not_found' }, 404, NO_REFERRER);
  const form = isForm(req);
  let raw: string;
  try {
    raw = await readCapped(req, 1024);
  } catch (e) {
    return json({ ok: false, error: e instanceof TooLargeError ? 'too_large' : 'bad_request' }, e instanceof TooLargeError ? 413 : 400, NO_REFERRER);
  }
  if (!isOriginAllowed(req.headers, req.url)) return json({ ok: false, error: 'forbidden_origin' }, 403, NO_REFERRER);

  let sig = new URL(req.url).searchParams.get('sig');
  if (form) sig = new URLSearchParams(raw).get('sig') ?? sig;
  else if (raw) {
    try {
      sig = (JSON.parse(raw) as { sig?: string })?.sig ?? sig;
    } catch {
      /* query sig */
    }
  }
  if (!verify(action, requestId, sig)) return json({ ok: false, error: 'bad_signature' }, 403, NO_REFERRER);

  if (!redisConfigured()) {
    return form ? seeOther(confirmPath(requestId, action, sig!), NO_REFERRER) : json({ ok: false, error: 'queue_unavailable' }, 503, NO_REFERRER);
  }
  if (action === 'done') {
    try {
      const r = await completeJob(requestId, Date.now());
      log('queue_marked', { requestId, action, changed: r.changed, status: r.status });
      if (form) return seeOther(`${confirmPath(requestId, action, sig!)}&r=${r.review}`, NO_REFERRER);
      return json({ ok: true, status: r.status, changed: r.changed, review: r.review }, 200, NO_REFERRER);
    } catch (e) {
      log('queue_mark_unavailable', { err: errName(e) });
      return json({ ok: false, error: 'queue_unavailable' }, 503, NO_REFERRER);
    }
  }
  try {
    const r = await mark(
      requestId,
      action === 'called' ? 'called' : 'cancelled',
      'dispatcher',
      Date.now(),
      AbortSignal.timeout(site.queue.redisTimeoutMs),
    );
    log('queue_marked', { requestId, action, changed: r.changed, status: r.status });
    if (form) return seeOther(confirmPath(requestId, action, sig!), NO_REFERRER);
    return json({ ok: true, status: r.status, changed: r.changed, markedAt: r.markedAt }, 200, NO_REFERRER);
  } catch (e) {
    log('queue_mark_unavailable', { err: errName(e) });
    return json({ ok: false, error: 'queue_unavailable' }, 503, NO_REFERRER);
  }
}
