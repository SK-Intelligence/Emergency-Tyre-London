// Dispatcher taps "send review request": redirect their phone to WhatsApp with the customer and message filled in.
//   id + called signature (job pages)  -> also marks the job done.
//   e + sig + typed phone (/q/review)  -> a customer who rang directly.
// Drivers never hold either signature. The number is only ever in the form body or the WhatsApp redirect.
import { isOriginAllowed } from '@/lib/origin';
import { waRecipient } from '@/lib/phone';
import { errName, log } from '@/lib/log';
import { isRequestId } from '@/lib/queue';
import { completeJob, reviewWhatsAppUrl } from '@/lib/review';
import { type ManualState, claimManualReview } from '@/lib/review-manual';
import { reviewAnyPath, verify, verifyReviewAny } from '@/lib/sign';
import { TooLargeError, isForm, json, readCapped, seeOther } from '../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

const NO_REFERRER = { 'referrer-policy': 'no-referrer' };

export async function POST(req: Request): Promise<Response> {
  if (!isForm(req)) return json({ ok: false, error: 'bad_request' }, 400, NO_REFERRER);
  let f: URLSearchParams;
  try {
    f = new URLSearchParams(await readCapped(req, 1024));
  } catch (e) {
    const big = e instanceof TooLargeError;
    return json({ ok: false, error: big ? 'too_large' : 'bad_request' }, big ? 413 : 400, NO_REFERRER);
  }
  if (!isOriginAllowed(req.headers, req.url)) return json({ ok: false, error: 'forbidden_origin' }, 403, NO_REFERRER);
  const sig = f.get('sig');
  const id = f.get('id');
  if (id !== null) {
    if (!isRequestId(id) || !verify('called', id, sig)) return json({ ok: false, error: 'bad_signature' }, 403, NO_REFERRER);
    const page = `/q/${id}/called?sig=${encodeURIComponent(sig!)}`;
    try {
      const r = await completeJob(id, Date.now(), true);
      // No number to open (or it already went out): the job page says what to do.
      return seeOther(r.to ? reviewWhatsAppUrl(r.to) : page, NO_REFERRER);
    } catch (err) {
      log('queue_mark_unavailable', { err: errName(err) });
      return seeOther(`${page}&err=1`, NO_REFERRER);
    }
  }

  const e = f.get('e');
  if (!verifyReviewAny(e, sig)) return json({ ok: false, error: 'bad_signature' }, 403, NO_REFERRER);
  const back = (state: ManualState) => seeOther(`${reviewAnyPath(Number(e))}&r=${state}`, NO_REFERRER);
  const to = waRecipient(f.get('phone') ?? '');
  if (!to) return back('bad_number');
  if (f.get('ok') !== '1') return back('not_confirmed');
  if (!(await claimManualReview(to))) return back('already_sent');
  log('review_manual', { review: 'opened' });
  return seeOther(reviewWhatsAppUrl(to), NO_REFERRER);
}
