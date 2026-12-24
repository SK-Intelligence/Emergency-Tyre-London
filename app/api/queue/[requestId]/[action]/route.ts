// Signed dispatcher links (plan §5 Lane C).
//   GET  ?sig=  -> verify only, 303 to the noindex confirm page (email scanners prefetch GETs).
//   POST (sig)  -> mark called / cancelled; idempotent.
//   POST done   -> job finished (from open or called): one WhatsApp review request to the customer.
import { site } from '@/lib/config';
import { countJob } from '@/lib/job-counts';
import { errName, log } from '@/lib/log';
import { isOriginAllowed } from '@/lib/origin';
import { isRequestId, mark } from '@/lib/queue';
import { redisConfigured } from '@/lib/redis';
import { completeJob } from '@/lib/review';
import { isSignedAction, verify, verifyDone } from '@/lib/sign';
import { TooLargeError, isForm, json, readCapped, seeOther } from '../../../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ requestId: string; action: string }> };
const NO_REFERRER = { 'referrer-policy': 'no-referrer' };

// done links also carry their expiry (e), which the signature binds.
const confirmPath = (id: string, action: string, sig: string, e: string | null = null) =>
  `/q/${id}/${action}?${action === 'done' ? `e=${encodeURIComponent(e ?? '')}&` : ''}sig=${encodeURIComponent(sig)}`;

const verifyAction = (action: string, id: string, sig: string | null, e: string | null): boolean =>
  action === 'done' ? verifyDone(id, e, sig) : isSignedAction(action) && verify(action, id, sig);

export async function GET(req: Request, ctx: Ctx): Promise<Response> {
  const { requestId, action } = await ctx.params;
  if (!isRequestId(requestId) || !isSignedAction(action)) return json({ ok: false, error: 'not_found' }, 404, NO_REFERRER);
  const q = new URL(req.url).searchParams;
  const sig = q.get('sig');
  const e = q.get('e');
  if (!verifyAction(action, requestId, sig, e)) return json({ ok: false, error: 'bad_signature' }, 403, NO_REFERRER);
  return seeOther(confirmPath(requestId, action, sig!, e), NO_REFERRER);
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

  const q = new URL(req.url).searchParams;
  let sig = q.get('sig');
  let e = q.get('e');
  if (form) {
    const f = new URLSearchParams(raw);
    sig = f.get('sig') ?? sig;
    e = f.get('e') ?? e;
  } else if (raw) {
    try {
      const j = JSON.parse(raw) as { sig?: string; e?: string | number };
      sig = j?.sig ?? sig;
      e = j?.e != null ? String(j.e) : e;
    } catch {
      /* query sig */
    }
  }
  if (!verifyAction(action, requestId, sig, e)) return json({ ok: false, error: 'bad_signature' }, 403, NO_REFERRER);

  if (!redisConfigured()) {
    return form ? seeOther(confirmPath(requestId, action, sig!, e), NO_REFERRER) : json({ ok: false, error: 'queue_unavailable' }, 503, NO_REFERRER);
  }
  if (action === 'done') {
    try {
      const r = await completeJob(requestId, Date.now());
      log('queue_marked', { requestId, action, changed: r.changed, status: r.status });
      if (r.changed) await countJob('done');
      if (form) return seeOther(`${confirmPath(requestId, action, sig!, e)}&r=${r.review}`, NO_REFERRER);
      return json({ ok: true, status: r.status, changed: r.changed, review: r.review }, 200, NO_REFERRER);
    } catch (err) {
      log('queue_mark_unavailable', { err: errName(err) });
      // A person tapped a button: show the page again with the "try again" message, not raw JSON.
      if (form) return seeOther(`${confirmPath(requestId, action, sig!, e)}&err=1`, NO_REFERRER);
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
    if (r.changed) await countJob(action === 'called' ? 'called' : 'cancelled');
    if (form) return seeOther(confirmPath(requestId, action, sig!), NO_REFERRER);
    return json({ ok: true, status: r.status, changed: r.changed, markedAt: r.markedAt }, 200, NO_REFERRER);
  } catch (e) {
    log('queue_mark_unavailable', { err: errName(e) });
    return json({ ok: false, error: 'queue_unavailable' }, 503, NO_REFERRER);
  }
}
