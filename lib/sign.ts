// Action-scoped HMAC signatures for dispatcher links (plan §5 Lane C).
// sig = base64url(HMAC-SHA256(QUEUE_SIGNING_SECRET, `${action}:${id}`)); a `called` sig can't cancel.
import { createHmac, timingSafeEqual } from 'node:crypto';

export const SIGNED_ACTIONS = ['called', 'cancel'] as const;
export type SignedAction = (typeof SIGNED_ACTIONS)[number];

export const isSignedAction = (s: unknown): s is SignedAction =>
  typeof s === 'string' && (SIGNED_ACTIONS as readonly string[]).includes(s);

/** Secrets shorter than this count as unset (fail closed); check-go-live asserts the same. */
export const MIN_SECRET_BYTES = 32;

export function signingSecret(): string | null {
  const s = process.env.QUEUE_SIGNING_SECRET;
  return s && Buffer.byteLength(s, 'utf8') >= MIN_SECRET_BYTES ? s : null;
}

export function sign(action: SignedAction, id: string, secret: string | null = signingSecret()): string | null {
  if (!secret) return null;
  return createHmac('sha256', secret).update(`${action}:${id}`).digest('base64url');
}

/** Constant-time check. Missing secret or sig => false. */
export function verify(
  action: SignedAction,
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
