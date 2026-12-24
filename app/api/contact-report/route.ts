// Weekly contact report (Vercel Cron, Mondays 08:00 UTC, Authorization: Bearer ${CRON_SECRET}). Reads counters only.
import { site } from '@/lib/config';
import { jobReportKeys, reportKeys, reportText } from '@/lib/contact-report';
import { sendEmail } from '@/lib/delivery/email';
import { errName, log } from '@/lib/log';
import { redisCall } from '@/lib/redis';
import { cronAuthorised } from '../_lib/cron';
import { json } from '../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

const TIMEOUT_MS = 5000;

export async function GET(req: Request): Promise<Response> {
  if (!cronAuthorised(req)) return json({ ok: false, error: 'unauthorised' }, 401);
  const now = Date.now();
  const keys = [...reportKeys(now), ...jobReportKeys(now)];
  let counts: (string | null)[];
  try {
    counts = await redisCall(AbortSignal.timeout(TIMEOUT_MS), (r) => r.mget<(string | null)[]>(...keys));
  } catch (e) {
    log('contact_report_unavailable', { err: errName(e) });
    return json({ ok: false, error: 'counts_unavailable' }, 503);
  }
  const email = await sendEmail({ subject: `${site.name}: website contacts this week`, text: reportText(keys, counts) }, AbortSignal.timeout(TIMEOUT_MS));
  log('contact_report', { email });
  return json({ ok: email === 'accepted', email }, email === 'accepted' ? 200 : 500);
}
