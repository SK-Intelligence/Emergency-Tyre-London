// Job done -> a WhatsApp review request the dispatcher sends from the business phone. The site only opens WhatsApp
// with the customer and message filled in, so it comes from whichever number is on that phone (site.phone).
import { site } from './config';
import { countJob } from './job-counts';
import { errName, log } from './log';
import { waRecipient } from './phone';
import { type RequestStatus, markDone } from './queue';
import { TRACK_LINK_TTL_MS } from './sign';
import { endSession } from './tracking';

/** Redirects to the Google review form (next.config.ts /review). */
export const REVIEW_LINK = 'https://emergencytyrelondon.co.uk/review';
export const REVIEW_MESSAGE = `Hi, thanks for choosing 247 Emergency Tyres. If you have a minute, an honest Google review would really help us: ${REVIEW_LINK}`;

/** `to` = E.164 digits without "+". Holds the number: only ever a redirect target, never logged or put in a page. */
export const reviewWhatsAppUrl = (to: string) => `https://wa.me/${to}?text=${encodeURIComponent(REVIEW_MESSAGE)}`;

/** When the dispatcher last opened the request in WhatsApp, or null. */
export function openedAt(flag: string | null): number | null {
  const at = flag?.startsWith('opened:') ? Number(flag.slice('opened:'.length)) : NaN;
  return Number.isFinite(at) ? at : null;
}

export type CompleteResult = {
  status: RequestStatus;
  changed: boolean;
  /** WhatsApp digits, only when the review request was asked for and there is a number to send it to. */
  to: string | null;
};

/** Throws only if the done step itself can't reach Redis. */
export async function completeJob(id: string, now: number, openReview = false): Promise<CompleteResult> {
  const redisSignal = () => AbortSignal.timeout(site.queue.redisTimeoutMs);
  const r = await markDone(id, openReview, now, redisSignal());
  // The job is over: end live tracking too (the customer's link shows "finished"). Best effort.
  if (r.changed && r.createdAt) {
    await endSession(id, r.createdAt + TRACK_LINK_TTL_MS, now, redisSignal()).catch((e: unknown) =>
      log('track_end_unavailable', { requestId: id, err: errName(e) }),
    );
  }
  if (r.changed) await countJob('done');
  const to = r.tel ? waRecipient(r.tel) : null;
  log('queue_marked', { requestId: id, action: 'done', changed: r.changed, status: r.status, review: openReview ? to !== null : null });
  return { status: r.status, changed: r.changed, to };
}
