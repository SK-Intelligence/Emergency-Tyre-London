// Monthly channel self-test (Vercel Cron on the 1st at 09:00 UTC, Authorization: Bearer ${CRON_SECRET});
// it can also be run by hand with the same bearer token.
// Email failure is reported via the channel_alert WhatsApp template (free-form text isn't allowed
// outside the 24 h window); WhatsApp failure is reported by email. Also reports yesterday's
// unmarked-entry count so a dispatcher who never taps the links is visible.
import { createHash, timingSafeEqual } from 'node:crypto';
import { site } from '@/lib/config';
import { formatReceived } from '@/lib/delivery/alert';
import { sendEmail } from '@/lib/delivery/email';
import { sendCallbackWhatsApp, sendChannelAlertWhatsApp } from '@/lib/delivery/whatsapp';
import { errName, log } from '@/lib/log';
import { londonDate, unmarkedCount } from '@/lib/queue';
import { redisConfigured } from '@/lib/redis';
import { json } from '../_lib/http';

export const runtime = 'nodejs';
export const preferredRegion = 'lhr1';
export const dynamic = 'force-dynamic';

const TIMEOUT_MS = 5000;
/** Placeholder id for the test alert's buttons (valid format, never in the queue). */
const SELFTEST_ID = 'selftest00000000000000';

function authorised(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  const got = req.headers.get('authorization');
  if (!secret || !got) return false;
  const a = createHash('sha256').update(got).digest();
  const b = createHash('sha256').update(`Bearer ${secret}`).digest();
  return timingSafeEqual(a, b);
}

export async function GET(req: Request): Promise<Response> {
  if (!authorised(req)) return json({ ok: false, error: 'unauthorised' }, 401);
  const now = Date.now();

  let unmarked: number | null = null;
  if (redisConfigured()) {
    try {
      unmarked = await unmarkedCount(londonDate(now - 86_400_000), AbortSignal.timeout(site.queue.redisTimeoutMs));
    } catch (e) {
      log('selftest_queue_unavailable', { err: errName(e) });
    }
  }
  const unmarkedText = unmarked === null ? 'n/a' : String(unmarked);

  const [whatsapp, email] = await Promise.all([
    sendCallbackWhatsApp(
      {
        requestId: SELFTEST_ID,
        problem: 'not_sure',
        safe: true,
        phoneE164: site.phone.e164,
        location: { kind: 'text', text: `Monthly self-test — unmarked yesterday: ${unmarkedText}` },
        createdAt: now,
        source: '/api/dispatch-selftest',
        position: null,
        linkBase: site.templateBaseUrl,
      },
      AbortSignal.timeout(TIMEOUT_MS),
    ),
    sendEmail(
      {
        subject: `${site.name} monthly self-test — ${formatReceived(now)}`,
        text: `Monthly channel self-test.\nUnmarked queue entries yesterday: ${unmarkedText}\nNo action needed if you received this.`,
      },
      AbortSignal.timeout(TIMEOUT_MS),
    ),
  ]);

  let reported: string | null = null;
  if (email !== 'accepted' && email !== 'not_configured' && whatsapp === 'accepted') {
    reported = await sendChannelAlertWhatsApp('Email (Resend)', now, AbortSignal.timeout(TIMEOUT_MS));
  } else if (whatsapp !== 'accepted' && whatsapp !== 'not_configured' && email === 'accepted') {
    reported = await sendEmail(
      {
        subject: `⚠️ ${site.name}: WhatsApp failed its monthly self-test`,
        text: `WhatsApp (${whatsapp}) failed its monthly self-test at ${formatReceived(now)}.\nLeads still arrive by email. Please check the WhatsApp token/template today.`,
      },
      AbortSignal.timeout(TIMEOUT_MS),
    );
  }

  const ok = whatsapp === 'accepted' && email === 'accepted';
  log(ok ? 'selftest_ok' : 'selftest_failed', { whatsapp, email, reported, unmarked });
  return json({ ok, whatsapp, email, reported, unmarkedYesterday: unmarked }, ok ? 200 : 500);
}
