// Daily totals of what the team did with job alerts (email or WhatsApp), for the weekly report.
// Counts only: no request id, number or location. Never sent to Google.
import { EVENT_TTL_SEC, utcDay } from './events';
import { errName, log } from './log';
import { redisCall } from './redis';

export const JOB_ACTIONS = ['called', 'cancelled', 'tracking', 'done'] as const;
export type JobAction = (typeof JOB_ACTIONS)[number];

export const jobKey = (day: string, action: JobAction): string => `evj:${day}:${action}`;

/** Short: the button (or the driver's first position) is waiting. */
const COUNT_TIMEOUT_MS = 500;

const JOB_SCRIPT = `
local n = redis.call('INCR', KEYS[1])
if n == 1 then redis.call('EXPIRE', KEYS[1], tonumber(ARGV[1])) end
return n
`;

/** Call only when the action really changed the job. Best effort: a failed count never fails the button. */
export async function countJob(action: JobAction, now: number = Date.now()): Promise<void> {
  try {
    await redisCall(AbortSignal.timeout(COUNT_TIMEOUT_MS), (r) => r.eval(JOB_SCRIPT, [jobKey(utcDay(now), action)], [String(EVENT_TTL_SEC)]));
  } catch (e) {
    log('job_count_unavailable', { action, err: errName(e) });
  }
}
