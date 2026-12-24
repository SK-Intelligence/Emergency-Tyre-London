// Weekly "how customers got in touch" email: the site's own cookie-free counts, by contact type and visit source.
import { EVENT_TYPES, VISIT_SOURCES, sourceKey, utcDay, type EventType, type VisitSource } from './events';
import { JOB_ACTIONS, jobKey, type JobAction } from './job-counts';

export const REPORT_DAYS = 7;
const TYPES = EVENT_TYPES.filter((t) => t !== 'ai_landing');
const TYPE_LABEL: Record<Exclude<EventType, 'ai_landing'>, string> = {
  call_click: 'Tapped Call', whatsapp_click: 'Tapped WhatsApp', email_click: 'Tapped email',
  message_click: 'Opened "Message the team"', callback_submit: 'Sent a call-back request',
};
const SOURCE_LABEL: Record<VisitSource, string> = {
  ad: 'Google ad', search: 'Google or other search', ai: 'AI assistant', social: 'Social media',
  referral: 'Another website', site: 'Not known (moved between our pages)', direct: 'Typed in, saved or an app', unknown: 'Not recorded',
};

const JOB_LABEL: Record<JobAction, string> = {
  called: 'Marked as called', cancelled: 'No answer / cancelled', tracking: 'Live tracking started', done: 'Marked as finished',
};

/** The last seven full UTC days, oldest first. */
export const reportDays = (now: number): string[] =>
  Array.from({ length: REPORT_DAYS }, (_, i) => utcDay(now - (REPORT_DAYS - i) * 86_400_000));

export function reportKeys(now: number): string[] {
  return TYPES.flatMap((t) => VISIT_SOURCES.flatMap((s) => reportDays(now).map((d) => sourceKey(d, t, s))));
}

export const jobReportKeys = (now: number): string[] => JOB_ACTIONS.flatMap((a) => reportDays(now).map((d) => jobKey(d, a)));

export function reportText(keys: readonly string[], counts: readonly (string | number | null)[]): string {
  const byType = new Map<string, Map<string, number>>();
  const jobs = new Map<string, number>();
  keys.forEach((k, i) => {
    const n = Number(counts[i] ?? 0) || 0;
    if (!n) return;
    const [prefix, , type, from] = k.split(':');
    if (prefix === 'evj') { jobs.set(type, (jobs.get(type) ?? 0) + n); return; }
    const row = byType.get(type) ?? new Map<string, number>();
    row.set(from, (row.get(from) ?? 0) + n);
    byType.set(type, row);
  });
  const blocks = TYPES.map((t) => {
    const row = byType.get(t) ?? new Map<string, number>();
    const total = [...row.values()].reduce((a, b) => a + b, 0);
    const lines = VISIT_SOURCES.filter((s) => row.get(s)).map((s) => `  ${SOURCE_LABEL[s]}: ${row.get(s)}`);
    return [`${TYPE_LABEL[t]}: ${total}`, ...lines].join('\n');
  });
  return [
    'How people got in touch through the website in the last 7 days:',
    ...blocks,
    'These are taps, not confirmed calls, and one person can tap more than once. Calls made straight from a Google ad or your Google profile are not included: see Google Ads and Google Business Profile for those.',
    ['What your team did with job alerts (from the email or WhatsApp alert and the pages it opens):', ...JOB_ACTIONS.map((a) => `  ${JOB_LABEL[a]}: ${jobs.get(a) ?? 0}`)].join('\n'),
    'Each job counts once per step. Requests the customer cancelled themselves are not included. The "Call customer" button dials straight from your phone, so it cannot be counted.',
  ].join('\n\n');
}
