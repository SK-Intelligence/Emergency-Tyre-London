// POST from /q/review: one WhatsApp review request to a customer who rang directly.
// Needs the signed, expiring review link. The number travels only in the form body, never in a URL.
import { isOriginAllowed } from '@/lib/origin';
import { waRecipient } from '@/lib/phone';
import { type ManualState, sendManualReview } from '@/lib/review-manual';
import { reviewAnyPath, verifyReviewAny } from '@/lib/sign';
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
  const e = f.get('e');
  if (!verifyReviewAny(e, f.get('sig'))) return json({ ok: false, error: 'bad_signature' }, 403, NO_REFERRER);

  const to = waRecipient(f.get('phone') ?? '');
  let state: ManualState;
  if (!to) state = 'bad_number';
  else if (f.get('ok') !== '1') state = 'not_confirmed';
  else state = await sendManualReview(to);
  return seeOther(`${reviewAnyPath(Number(e))}&r=${state}`, NO_REFERRER);
}
