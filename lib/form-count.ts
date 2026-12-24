// Counts a call-back request sent from the plain /call-me-back form in the site's own daily totals.
// The chat reports its own submit from the browser; a plain form post has no script to do that.
// The browser's visit source is not known here, so it is stored as 'unknown'.
import { EVENT_SCRIPT, eventScriptArgs, normEventPath, utcDay } from './events';
import { errName, log } from './log';
import { hashKey, normIp } from './ratelimit';
import { redisCall, redisConfigured } from './redis';

/** Short: the customer is waiting for the confirmation page. */
const COUNT_TIMEOUT_MS = 500;

/** Call only once the request has been delivered. Best effort: a failed count never fails the request. */
export async function countFormCallback(source: string, ip: string): Promise<void> {
  if (!redisConfigured()) return;
  try {
    const { keys, args } = eventScriptArgs(utcDay(), 'callback_submit', normEventPath(source), hashKey(normIp(ip)));
    await redisCall(AbortSignal.timeout(COUNT_TIMEOUT_MS), (r) => r.eval(EVENT_SCRIPT, keys, args));
  } catch (e) {
    log('form_count_unavailable', { err: errName(e) });
  }
}
