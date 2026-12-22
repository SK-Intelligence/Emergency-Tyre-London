// Review request for a customer who rang directly, so there is no job record. Only ever runs when the
// dispatcher types a number on /q/review and taps send. The number is never stored or logged.
import { site } from './config';
import { reviewConfig, sendReviewWhatsApp } from './delivery/whatsapp';
import { errName, log } from './log';
import { redisCall } from './redis';
import { reviewPhoneHash } from './sign';

const SEND_TIMEOUT_MS = 5000;
/** One request per number in this window. */
export const MANUAL_CLAIM_SEC = 30 * 24 * 60 * 60;
/** After a failed send the number can be tried again this much later (it may still have been delivered). */
export const MANUAL_RETRY_SEC = 10 * 60;
/** Ceiling per UTC day: limits the cost and nuisance if the private link ever leaks. */
export const MANUAL_PER_DAY = 40;

export const MANUAL_STATES = ['sent', 'already_sent', 'failed', 'limit', 'not_configured', 'unavailable', 'bad_number', 'not_confirmed'] as const;
export type ManualState = (typeof MANUAL_STATES)[number];
export const isManualState = (s: unknown): s is ManualState =>
  typeof s === 'string' && (MANUAL_STATES as readonly string[]).includes(s);

export const manualKeys = (hash: string, now: number) => ({
  claim: `rvm:${hash}`,
  day: `rvmday:${new Date(now).toISOString().slice(0, 10)}`,
});

// KEYS = claim, day. ARGV = retry sec, per-day limit. The short first TTL covers a sender that dies mid-send.
const CLAIM_SCRIPT = `
if redis.call('EXISTS', KEYS[1]) == 1 then return redis.call('GET', KEYS[1]) end
if tonumber(redis.call('GET', KEYS[2]) or '0') >= tonumber(ARGV[2]) then return 'limit' end
redis.call('INCR', KEYS[2])
redis.call('EXPIRE', KEYS[2], 172800)
redis.call('SET', KEYS[1], 'pending', 'EX', tonumber(ARGV[1]))
return 'claimed'
`;

/** `to` = E.164 digits without "+". Without Redis nothing is sent (no way to stop repeats). */
export async function sendManualReview(to: string, now: number = Date.now()): Promise<ManualState> {
  if (!reviewConfig()) return 'not_configured';
  const hash = reviewPhoneHash(to);
  if (!hash) return 'unavailable';
  const keys = manualKeys(hash, now);
  const signal = () => AbortSignal.timeout(site.queue.redisTimeoutMs);

  let claim: string;
  try {
    claim = await redisCall(signal(), (r) =>
      r.eval<string[], string>(CLAIM_SCRIPT, [keys.claim, keys.day], [String(MANUAL_RETRY_SEC), String(MANUAL_PER_DAY)]),
    );
  } catch (e) {
    log('review_manual_unavailable', { err: errName(e) });
    return 'unavailable';
  }
  if (claim === 'limit') return 'limit';
  if (claim === 'sent') return 'already_sent';
  if (claim !== 'claimed') return 'failed';

  const accepted = (await sendReviewWhatsApp(to, AbortSignal.timeout(SEND_TIMEOUT_MS))) === 'accepted';
  if (accepted) {
    await redisCall(signal(), (r) => r.set(keys.claim, 'sent', { ex: MANUAL_CLAIM_SEC })).catch((e: unknown) =>
      log('review_flag_unavailable', { err: errName(e) }),
    );
  }
  const state: ManualState = accepted ? 'sent' : 'failed';
  log('review_manual', { review: state });
  return state;
}
