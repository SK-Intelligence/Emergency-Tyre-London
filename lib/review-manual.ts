// Review request for a customer who rang directly, so there is no job record. Only ever runs when the
// dispatcher types a number on /q/review and taps send. The number is never stored or logged.
import { site } from './config';
import { reviewConfig, sendReviewWhatsApp } from './delivery/whatsapp';
import { errName, log } from './log';
import { redisCall } from './redis';
import { PENDING_STALE_MS } from './review';
import { reviewPhoneHash } from './sign';

const SEND_TIMEOUT_MS = 5000;
/** One request per number in this window. */
export const MANUAL_CLAIM_SEC = 30 * 24 * 60 * 60;
/** After WhatsApp clearly refuses a send, the number can be tried again this much later. */
export const MANUAL_RETRY_SEC = 10 * 60;
/** Ceiling per UTC day: limits the cost and nuisance if the private link ever leaks. */
export const MANUAL_PER_DAY = 40;

export const MANUAL_STATES = ['sent', 'already_sent', 'sending', 'unknown', 'failed', 'limit', 'not_configured', 'unavailable', 'bad_number', 'not_confirmed'] as const;
export type ManualState = (typeof MANUAL_STATES)[number];
export const isManualState = (s: unknown): s is ManualState =>
  typeof s === 'string' && (MANUAL_STATES as readonly string[]).includes(s);

export const manualKeys = (hash: string, now: number) => ({
  claim: `rvm:${hash}`,
  day: `rvmday:${new Date(now).toISOString().slice(0, 10)}`,
});

// KEYS = claim, day. ARGV = claim sec, per-day limit, now ms. Claimed for the full window up front, so a sender
// that dies or times out after WhatsApp accepted can never lead to a second message.
const CLAIM_SCRIPT = `
if redis.call('EXISTS', KEYS[1]) == 1 then return redis.call('GET', KEYS[1]) end
if tonumber(redis.call('GET', KEYS[2]) or '0') >= tonumber(ARGV[2]) then return 'limit' end
redis.call('INCR', KEYS[2])
redis.call('EXPIRE', KEYS[2], 172800)
redis.call('SET', KEYS[1], 'pending:' .. ARGV[3], 'EX', tonumber(ARGV[1]))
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
      r.eval<string[], string>(CLAIM_SCRIPT, [keys.claim, keys.day], [String(MANUAL_CLAIM_SEC), String(MANUAL_PER_DAY), String(now)]),
    );
  } catch (e) {
    log('review_manual_unavailable', { err: errName(e) });
    return 'unavailable';
  }
  if (claim === 'limit') return 'limit';
  if (claim === 'sent') return 'already_sent';
  if (claim === 'failed') return 'failed';
  if (claim !== 'claimed') return now - Number(claim.slice('pending:'.length)) < PENDING_STALE_MS ? 'sending' : 'unknown';

  const outcome = await sendReviewWhatsApp(to, AbortSignal.timeout(SEND_TIMEOUT_MS));
  const state: ManualState = outcome === 'accepted' ? 'sent' : outcome === 'unknown' ? 'unknown' : 'failed';
  // unknown keeps the pending claim (read back as unknown once stale), so it is never re-sent.
  if (state !== 'unknown') {
    const ex = state === 'sent' ? MANUAL_CLAIM_SEC : MANUAL_RETRY_SEC;
    await redisCall(signal(), (r) => r.set(keys.claim, state, { ex })).catch((e: unknown) =>
      log('review_flag_unavailable', { err: errName(e) }),
    );
  }
  log('review_manual', { review: state });
  return state;
}
