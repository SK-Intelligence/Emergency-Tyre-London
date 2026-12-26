// Action-scoped HMAC signatures for dispatcher links (plan §5 Lane C).
// sig = base64url(HMAC-SHA256(QUEUE_SIGNING_SECRET, `${action}:${id}`)); a `called` sig can't cancel.
import { createHmac, timingSafeEqual } from 'node:crypto';

// done: the job is finished (from open or called) and the customer gets one review request. Unlike
// called/cancel, its signature also binds an expiry (signDone / verifyDone), like the tracking links.
export const SIGNED_ACTIONS = ['called', 'cancel', 'done'] as const;
export type SignedAction = (typeof SIGNED_ACTIONS)[number];

export const isSignedAction = (s: unknown): s is SignedAction =>
  typeof s === 'string' && (SIGNED_ACTIONS as readonly string[]).includes(s);

/**
 * Live-tracking capabilities, deliberately NOT in SIGNED_ACTIONS (the queue routes accept only
 * those). track-drive may post positions and end the session; track-view may only read.
 */
export type TrackAction = 'track-drive' | 'track-view';
/** The dispatcher's "send a review request to any customer" page (/q/review). Not tied to a job. */
type ReviewAnyAction = 'review-any';
type AnyAction = SignedAction | TrackAction | ReviewAnyAction;
/** Actions whose signature binds `${id}.${exp}`. */
type ExpiringAction = TrackAction | ReviewAnyAction | 'done';

/** Secrets shorter than this count as unset (fail closed); check-go-live asserts the same. */
export const MIN_SECRET_BYTES = 32;

export function signingSecret(): string | null {
  const s = process.env.QUEUE_SIGNING_SECRET;
  return s && Buffer.byteLength(s, 'utf8') >= MIN_SECRET_BYTES ? s : null;
}

export function sign(action: AnyAction, id: string, secret: string | null = signingSecret()): string | null {
  if (!secret) return null;
  return createHmac('sha256', secret).update(`${action}:${id}`).digest('base64url');
}

/** Constant-time check. Missing secret or sig => false. */
export function verify(
  action: AnyAction,
  id: string,
  sig: string | null | undefined,
  secret: string | null = signingSecret(),
): boolean {
  if (!secret || typeof sig !== 'string' || sig.length === 0 || sig.length > 64) return false;
  const expected = Buffer.from(sign(action, id, secret)!, 'utf8');
  const given = Buffer.from(sig, 'utf8');
  if (given.length !== expected.length) {
    // Still do a compare so the timing doesn't depend on where the mismatch is.
    timingSafeEqual(expected, expected);
    return false;
  }
  return timingSafeEqual(expected, given);
}

/** Path suffix after `/api/queue/` (the WhatsApp button's dynamic part): "{id}/called?sig=…". */
export function actionSuffix(id: string, action: SignedAction): string {
  const sig = sign(action, id) ?? '';
  return `${id}/${action}?sig=${encodeURIComponent(sig)}`;
}

/** Full dispatcher URL on a base origin. */
export const actionUrl = (base: string, id: string, action: SignedAction): string =>
  `${base.replace(/\/$/, '')}/api/queue/${actionSuffix(id, action)}`;

/** Tracking links stay valid this long after they are issued (the session itself ends sooner). */
export const TRACK_LINK_TTL_MS = 12 * 60 * 60 * 1000;

/** The signed scope binds the job id AND the expiry, so neither can be swapped. */
const trackScope = (id: string, exp: number) => `${id}.${exp}`;

export const signTrack = (action: ExpiringAction, id: string, exp: number, secret: string | null = signingSecret()): string | null =>
  sign(action, trackScope(id, exp), secret);

/** Valid signature for this action, job and expiry, and not yet expired. */
export function verifyTrack(
  action: ExpiringAction,
  id: string,
  exp: unknown,
  sig: string | null | undefined,
  now: number = Date.now(),
  secret: string | null = signingSecret(),
): boolean {
  const e = typeof exp === 'string' && /^\d{13}$/.test(exp) ? Number(exp) : typeof exp === 'number' ? exp : NaN;
  if (!Number.isSafeInteger(e) || e <= now) return false;
  return verify(action, trackScope(id, e), sig, secret);
}

/** Query string for a tracking link: "e={exp}&sig={sig}". */
export function trackQuery(action: TrackAction, id: string, exp: number): string {
  return `e=${exp}&sig=${encodeURIComponent(signTrack(action, id, exp) ?? '')}`;
}

/** Dispatcher's tracking page (under /q/, so noindex + no-referrer + kept on the alias host). */
export const trackDispatchUrl = (base: string, id: string, exp: number): string =>
  `${base.replace(/\/$/, '')}/q/${id}/track?${trackQuery('track-drive', id, exp)}`;

/**
 * A job's record, its customer number and its Job done link last as long as we keep the alert that carries the
 * buttons (12 months, see /privacy), so the team can finish a job whenever they get to it. The number goes sooner:
 * the moment the job is marked done or cancelled.
 */
export const JOB_TTL_MS = 365 * 24 * 60 * 60 * 1000;

/** Done link expiry, anchored to the job so re-opening a page can't extend it. */
export const doneExpiry = (createdAt: number): number => createdAt + JOB_TTL_MS;

export const signDone = (id: string, exp: number, secret: string | null = signingSecret()): string | null =>
  signTrack('done', id, exp, secret);

/** A plain sign('done', id) never verifies here: the scope must carry the expiry. */
export const verifyDone = (id: string, exp: unknown, sig: string | null | undefined, now: number = Date.now()): boolean =>
  verifyTrack('done', id, exp, sig, now);

/** Query string for a done link: "e={exp}&sig={sig}". */
export const doneQuery = (id: string, exp: number): string =>
  `e=${exp}&sig=${encodeURIComponent(signDone(id, exp) ?? '')}`;

/** The dispatcher bookmarks this page, so it lasts longer than a job link. Every new job alert leads to a fresh one. */
export const REVIEW_LINK_TTL_MS = 90 * 24 * 60 * 60 * 1000;

export const verifyReviewAny = (exp: unknown, sig: string | null | undefined, now: number = Date.now()): boolean =>
  verifyTrack('review-any', 'link', exp, sig, now);

/** Same-site path of the review page: "/q/review?e={exp}&sig={sig}". */
export const reviewAnyPath = (exp: number): string =>
  `/q/review?e=${exp}&sig=${encodeURIComponent(signTrack('review-any', 'link', exp) ?? '')}`;

/** Keyed hash of a customer's number, so the "already messaged" marker never holds the number. */
export const reviewPhoneHash = (to: string): string | null => sign('review-any', `tel:${to}`);
