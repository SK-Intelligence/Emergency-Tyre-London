// One dispatcher alert per window when the global paging circuit opens (security re-check #1).
// Claim: SET q:circuit:alerted 1 NX EX 600 (in-memory equivalent without Redis). The winner sends
// the channel_alert WhatsApp template + an email. Runs inside the request deadline, never throws.
import { site } from '../config';
import { type Deadline, stepSignal } from '../deadline';
import { errName, log } from '../log';
import { redisCall, redisConfigured } from '../redis';
import { sendEmail } from './email';
import { sendChannelAlertWhatsApp } from './whatsapp';

export const CIRCUIT_ALERT_KEY = 'q:circuit:alerted';
export const CIRCUIT_ALERT_WINDOW_SEC = 600;
/** Below this much budget left, skip the alert rather than risk the customer's response. */
export const CIRCUIT_ALERT_MIN_MS = 500;
const ALERT_TIMEOUT_MS = 5000;

export const CIRCUIT_ALERT_MESSAGE =
  'Paging paused — too many requests. New callbacks are arriving by email only for up to 10 minutes. Watch the dispatch inbox.';
/**
 * channel_alert's approved body is fixed ("…alert: {{1}} failed its daily self-test at {{2}}."),
 * so the message rides in {{1}}.
 */
const WA_PARAM = 'WhatsApp paging (PAUSED: too many requests; new callbacks by email only for up to 10 min — watch the dispatch inbox)';

let memAlertedUntil = 0;
export function resetCircuitAlert(): void {
  memAlertedUntil = 0;
}

async function claimWindow(deadline: Deadline): Promise<boolean> {
  if (!redisConfigured()) {
    const now = Date.now();
    if (memAlertedUntil > now) return false;
    memAlertedUntil = now + CIRCUIT_ALERT_WINDOW_SEC * 1000;
    return true;
  }
  const r = await redisCall(stepSignal(deadline, site.queue.redisTimeoutMs), (c) =>
    c.set(CIRCUIT_ALERT_KEY, '1', { nx: true, ex: CIRCUIT_ALERT_WINDOW_SEC }),
  );
  return r === 'OK';
}

export type CircuitAlertResult = 'sent' | 'partial' | 'failed' | 'already_alerted' | 'skipped';

/** Never throws; bounded by the request deadline. */
export async function alertCircuitOpen(deadline: Deadline, now: number = Date.now()): Promise<CircuitAlertResult> {
  try {
    if (deadline.left() < CIRCUIT_ALERT_MIN_MS) {
      log('circuit_alert_skipped', { reason: 'no_budget' });
      return 'skipped';
    }
    if (!(await claimWindow(deadline))) return 'already_alerted';
    const [wa, em] = await Promise.all([
      sendChannelAlertWhatsApp(WA_PARAM, now, stepSignal(deadline, ALERT_TIMEOUT_MS)),
      sendEmail(
        {
          subject: `⚠️ ${site.name}: paging paused — callbacks by email only`,
          text: `${CIRCUIT_ALERT_MESSAGE}\n\nThe global paging limit (${site.queue.pagingCircuitPer10Min} pages / 10 min) was reached. WhatsApp paging resumes automatically when the window ends.`,
        },
        stepSignal(deadline, ALERT_TIMEOUT_MS),
      ),
    ]);
    const ok = [wa, em].filter((o) => o === 'accepted').length;
    const result: CircuitAlertResult = ok === 2 ? 'sent' : ok === 1 ? 'partial' : 'failed';
    log(result === 'failed' ? 'circuit_alert_failed' : 'circuit_alert', { whatsapp: wa, email: em });
    return result;
  } catch (e) {
    log('circuit_alert_failed', { err: errName(e) });
    return 'failed';
  }
}
