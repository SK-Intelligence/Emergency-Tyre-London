// Job done -> one WhatsApp review request to the customer. Only ever runs from the signed `done`
// action (dispatcher or driver tap), never automatically. The number is never logged.
import { site } from './config';
import { reviewConfig, sendReviewWhatsApp } from './delivery/whatsapp';
import { errName, log } from './log';
import { waRecipient } from './phone';
import { type RequestStatus, markDone, setReviewOutcome } from './queue';
import { TRACK_LINK_TTL_MS } from './sign';
import { endSession } from './tracking';

const SEND_TIMEOUT_MS = 5000;

/**
 * sent: accepted by WhatsApp now. already_sent: an earlier tap sent it. sending: an earlier tap
 * claimed the send moments ago and is still waiting for WhatsApp.
 * not_configured: WHATSAPP_REVIEW_TEMPLATE_NAME etc. unset. failed: WhatsApp refused / timed out.
 * no_number: no usable UK mobile stored (e.g. a request made before this feature).
 * not_sent: the job is cancelled / expired, so nothing is sent.
 */
export const REVIEW_STATES = ['sent', 'already_sent', 'sending', 'not_configured', 'failed', 'no_number', 'not_sent'] as const;
export type ReviewState = (typeof REVIEW_STATES)[number];
export const isReviewState = (s: unknown): s is ReviewState =>
  typeof s === 'string' && (REVIEW_STATES as readonly string[]).includes(s);

/** A pending claim older than this is treated as failed (the sender died or timed out). */
export const PENDING_STALE_MS = 60_000;

/** Stored claim -> what an earlier tap achieved; null when there is no claim. */
export function claimState(flag: string | null, now: number = Date.now()): ReviewState | null {
  if (!flag) return null;
  if (flag === 'sent') return 'already_sent';
  if (flag === 'no_number') return 'no_number';
  if (flag.startsWith('pending:')) {
    const at = Number(flag.slice(8));
    return Number.isFinite(at) && now - at < PENDING_STALE_MS ? 'sending' : 'failed';
  }
  return 'failed';
}

export type CompleteResult = { status: RequestStatus; changed: boolean; review: ReviewState };

/** Throws only if the done step itself can't reach Redis. */
export async function completeJob(id: string, now: number): Promise<CompleteResult> {
  const redisSignal = () => AbortSignal.timeout(site.queue.redisTimeoutMs);
  const r = await markDone(id, reviewConfig() !== null, now, redisSignal());
  if (r.status !== 'done') return { status: r.status, changed: false, review: 'not_sent' };

  // The job is over: end live tracking too (the customer's link shows "finished"). Best effort.
  if (r.changed && r.createdAt) {
    await endSession(id, r.createdAt + TRACK_LINK_TTL_MS, now, redisSignal()).catch((e: unknown) =>
      log('track_end_unavailable', { requestId: id, err: errName(e) }),
    );
  }

  let review: ReviewState;
  if (r.tel) {
    const to = waRecipient(r.tel);
    const outcome = to ? await sendReviewWhatsApp(to, AbortSignal.timeout(SEND_TIMEOUT_MS)) : null;
    review = outcome === null ? 'no_number' : outcome === 'accepted' ? 'sent' : outcome === 'not_configured' ? 'not_configured' : 'failed';
    // The claim stays either way: a failed send is not retried (it may still have been delivered).
    await setReviewOutcome(id, review === 'sent' ? 'sent' : review === 'no_number' ? 'no_number' : 'failed', redisSignal()).catch((e: unknown) =>
      log('review_flag_unavailable', { requestId: id, err: errName(e) }),
    );
  } else if (r.priorReview) {
    review = claimState(r.priorReview, now) ?? 'failed';
  } else {
    review = reviewConfig() ? 'no_number' : 'not_configured';
  }
  log('review_request', { requestId: id, review, changed: r.changed });
  return { status: r.status, changed: r.changed, review };
}
