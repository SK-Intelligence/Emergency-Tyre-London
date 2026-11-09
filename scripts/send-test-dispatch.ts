// Send one test callback alert through the configured channels (GO-LIVE P0 #2).
//   npx tsx --env-file=.env.local scripts/send-test-dispatch.ts [--base https://emergency-tyre-london.vercel.app]
// Uses a fresh request id that is NOT in the queue, so Mark as called shows "expired" — that still
// proves the link, signature and confirm page work end to end.
import { site } from '@/lib/config';
import { createDeadline } from '@/lib/deadline';
import { deliver, resolveMode, anyChannelConfigured } from '@/lib/delivery';
import { emailConfig } from '@/lib/delivery/email';
import { waConfig } from '@/lib/delivery/whatsapp';
import { newRequestId } from '@/lib/queue';
import { signingSecret } from '@/lib/sign';

async function main() {
  const i = process.argv.indexOf('--base');
  const linkBase = i > 0 && process.argv[i + 1] ? process.argv[i + 1] : site.templateBaseUrl;
  if (!signingSecret()) console.warn('WARNING: QUEUE_SIGNING_SECRET is not set — the Mark as called links will 403.');
  console.log(`WhatsApp configured: ${waConfig() ? 'yes' : 'no'} · Email configured: ${emailConfig() ? 'yes' : 'no'}`);
  if (!anyChannelConfigured()) {
    console.error('No channel configured. Set the WHATSAPP_* and/or RESEND_API_KEY / DISPATCH_EMAIL_* env vars.');
    process.exit(2);
  }
  const requestId = newRequestId();
  const outcomes = await deliver(
    {
      requestId,
      problem: 'puncture',
      safe: true,
      phoneE164: site.phone.e164,
      location: { kind: 'text', text: 'TEST — dispatch channel check' },
      createdAt: Date.now(),
      source: '/test-dispatch',
      position: 1,
      linkBase,
    },
    createDeadline(site.queue.serverBudgetMs),
  );
  const mode = resolveMode(outcomes, true, false);
  console.log(JSON.stringify({ requestId, mode, ...outcomes }, null, 2));
  process.exit(mode === 'failed' ? 1 : 0);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
