// Review request for a customer who rang directly, so there is no job record. The dispatcher types the number on
// /q/review and WhatsApp opens on their phone. Only a keyed hash of the number is stored, to stop repeats.
import { site } from './config';
import { errName, log } from './log';
import { redisCall } from './redis';
import { openedAt } from './review';
import { reviewPhoneHash } from './sign';

/** One request per number in this window. */
export const MANUAL_CLAIM_SEC = 30 * 24 * 60 * 60;
/** WhatsApp was opened but send may not have been pressed: the same number can be opened again this long. */
export const MANUAL_REOPEN_MS = 10 * 60_000;

export const MANUAL_STATES = ['already_sent', 'bad_number', 'not_confirmed'] as const;
export type ManualState = (typeof MANUAL_STATES)[number];
export const isManualState = (s: unknown): s is ManualState =>
  typeof s === 'string' && (MANUAL_STATES as readonly string[]).includes(s);

export const manualKey = (hash: string) => `rvm:${hash}`;

/**
 * True when WhatsApp may be opened for this number (`to` = E.164 digits without "+"). The dispatcher still has to press
 * send, so if Redis can't answer they are let through rather than blocked.
 */
export async function claimManualReview(to: string, now: number = Date.now()): Promise<boolean> {
  const hash = reviewPhoneHash(to);
  if (!hash) return true;
  const key = manualKey(hash);
  try {
    const signal = AbortSignal.timeout(site.queue.redisTimeoutMs);
    const first = await redisCall(signal, (r) => r.set(key, `opened:${now}`, { nx: true, ex: MANUAL_CLAIM_SEC }));
    if (first) return true;
    const at = openedAt(String(await redisCall(signal, (r) => r.get<string>(key))));
    return at !== null && now - at < MANUAL_REOPEN_MS;
  } catch (e) {
    log('review_manual_unavailable', { err: errName(e) });
    return true;
  }
}
