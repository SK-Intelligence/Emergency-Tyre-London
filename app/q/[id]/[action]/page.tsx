// Dispatcher confirm page for signed links (plan §5 Lane C). GET never mutates: the one button POSTs.
// noindex, no-store (force-dynamic), no-referrer (meta here + header via next.config for /q/*).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CheckGlyph, PAGE_MAIN, SOLID_BUTTON, StatusBadge } from '@/components/callback/ui';
import { site } from '@/lib/config';
import { formatReceived } from '@/lib/delivery/alert';
import { REVIEW_LINK, REVIEW_TEMPLATE_BODY } from '@/lib/delivery/whatsapp';
import { type EntryInfo, getEntry, getReviewOutcome, isRequestId } from '@/lib/queue';
import { redisConfigured } from '@/lib/redis';
import { type ReviewState, claimState, isReviewState } from '@/lib/review';
import {
  TRACK_LINK_TTL_MS,
  type SignedAction,
  doneExpiry,
  doneQuery,
  isSignedAction,
  trackQuery,
  verify,
  verifyDone,
} from '@/lib/sign';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Confirm dispatch action',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

type Props = {
  params: Promise<{ id: string; action: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const LABEL: Record<SignedAction, string> = {
  called: 'Mark as called',
  cancel: 'Mark as no answer / cancel',
  done: 'Job done – send review request',
};

const REVIEW_TEXT: Record<Exclude<ReviewState, 'not_sent'>, string> = {
  sent: 'Job done. The customer has been sent a WhatsApp asking for a Google review.',
  already_sent: 'Job already done. A review request was already sent for this job.',
  sending: 'Job done. A review request for this job is being sent right now.',
  not_configured: "Job done. WhatsApp review requests aren't set up yet, so nothing was sent.",
  failed: "Job done, but the WhatsApp review request didn't go through.",
  no_number: "Job done. There's no WhatsApp number on this request, so nothing was sent.",
};

/** Manual fallback: the static review link, selectable in one tap, plus a WhatsApp share. */
function ReviewFallback() {
  const share = `https://wa.me/?text=${encodeURIComponent(`${REVIEW_TEMPLATE_BODY} ${REVIEW_LINK}`)}`;
  return (
    <div className="mt-4 rounded-2xl bg-surface px-5 py-4" data-testid="review-fallback">
      <p className="m-0 font-extrabold">Send the review link yourself:</p>
      <p className="m-0 mt-2 select-all break-all rounded-xl border-2 border-ink bg-white px-4 py-3 font-extrabold [font-variant-numeric:tabular-nums]">
        {REVIEW_LINK}
      </p>
      <a
        href={share}
        rel="noopener noreferrer"
        className="mt-2 inline-flex min-h-12 items-center font-extrabold text-brand-strong underline underline-offset-4"
      >
        Share the link on WhatsApp
      </a>
    </div>
  );
}

const time = (ts: number | null) => (ts ? formatReceived(ts).split(' ')[0] : '');

function closedText(e: EntryInfo): string {
  const at = e.markedAt ? ` at ${time(e.markedAt)}` : '';
  if (e.status === 'called') return `Already marked as called${at}.`;
  if (e.status === 'done') return 'This job is already marked done.';
  if (e.status === 'cancelled')
    return e.by === 'customer'
      ? `The customer cancelled this request${at} (they may have called you directly).`
      : `Already closed as no answer / cancelled${at}.`;
  return "This request is no longer in the live queue. If you haven't spoken to the customer, call them using the number in the alert.";
}

export default async function ConfirmPage({ params, searchParams }: Props) {
  const { id, action } = await params;
  if (!isRequestId(id) || !isSignedAction(action)) notFound();
  const sp = await searchParams;
  const sig = typeof sp.sig === 'string' ? sp.sig : null;
  const e = typeof sp.e === 'string' ? sp.e : null;
  const valid = action === 'done' ? verifyDone(id, e, sig) : verify(action, id, sig);
  const label = LABEL[action];
  const r = typeof sp.r === 'string' && isReviewState(sp.r) ? sp.r : null;
  // Set by the done route when Redis failed mid-tap: say so and offer the button again.
  const retry = sp.err === '1';

  let content: React.ReactNode;
  let tone: 'ok' | 'bad' | 'muted' | 'info' = 'info';
  let glyph: React.ReactNode = '!';
  let form: React.ReactNode = null;
  // Tracking link: only while the request is open or called, and always expiring createdAt + TTL after
  // the job was created, so re-opening this page can never mint a later-expiring link.
  let trackHref: string | null = null;
  // Called page, once the job is called: the next step is "Job done" (a fresh done signature).
  let doneHref: string | null = null;
  const warn = 'm-0 rounded-xl border-2 border-warn-ink bg-warn-bg px-4 py-3 font-extrabold text-warn-ink';
  if (!valid) {
    tone = 'bad';
    content = <p className={warn}>This link isn&apos;t valid. Use the buttons in the latest alert.</p>;
  } else if (!redisConfigured()) {
    tone = 'muted';
    content = <p className="m-0 text-lg">Queue not enabled — there&apos;s nothing to mark. Call the customer from the alert.</p>;
  } else {
    let entry: EntryInfo | null = null;
    try {
      entry = await getEntry(id, AbortSignal.timeout(site.queue.redisTimeoutMs));
    } catch {
      entry = null;
    }
    // Open or already called (the dispatcher marks called, then sends the driver); never for
    // cancelled / missing / expired jobs, nor once the anchored expiry has passed.
    if (
      entry &&
      action === 'called' &&
      (entry.status === 'open' || entry.status === 'called') &&
      entry.createdAt &&
      entry.createdAt + TRACK_LINK_TTL_MS > Date.now()
    )
      trackHref = `/q/${id}/track?${trackQuery('track-drive', id, entry.createdAt + TRACK_LINK_TTL_MS)}`;
    if (entry && action === 'called' && entry.status === 'called' && entry.createdAt && doneExpiry(entry.createdAt) > Date.now())
      doneHref = `/q/${id}/done?${doneQuery(id, doneExpiry(entry.createdAt))}`;
    if (!entry) {
      tone = 'bad';
      content = <p className={warn}>The queue isn&apos;t answering right now. Please try again in a minute.</p>;
    } else if (action === 'done' && entry.status === 'done') {
      // The stored claim wins over ?r= (which only says which tap this was). Without a claim,
      // r may only report the harmless no-send states.
      const flag = await getReviewOutcome(id, AbortSignal.timeout(site.queue.redisTimeoutMs)).catch(() => null);
      const stored = claimState(flag);
      const review: ReviewState | null = stored
        ? stored === 'already_sent' && r === 'sent'
          ? 'sent'
          : stored
        : r === 'not_configured' || r === 'no_number'
          ? r
          : null;
      const sent = review === 'sent' || review === 'already_sent' || review === 'sending';
      tone = sent ? 'ok' : 'muted';
      glyph = <CheckGlyph />;
      content = (
        <>
          <p className="m-0 text-xl font-extrabold leading-snug" data-testid="review-outcome">
            {review && review !== 'not_sent' ? REVIEW_TEXT[review] : 'This job is marked done.'}
          </p>
          {sent ? null : <ReviewFallback />}
        </>
      );
    } else if (action === 'done' && entry.status !== 'open' && entry.status !== 'called') {
      tone = 'muted';
      content = (
        <p className="m-0 text-xl font-extrabold leading-snug">
          {entry.status === 'cancelled' ? 'This request was cancelled' : 'This request is no longer active'}, so no review request is sent.
        </p>
      );
    } else if (action === 'done') {
      tone = 'ok';
      content = (
        <div className="rounded-2xl bg-surface px-5 py-4">
          {retry ? (
            <p className={`${warn} mb-3`} role="alert">
              The queue isn&apos;t answering right now. Please try again in a minute.
            </p>
          ) : null}
          <p className="m-0 text-sm text-muted">Job for</p>
          <p className="m-0 text-[1.75rem] font-extrabold leading-tight [font-variant-numeric:tabular-nums]">{entry.masked ?? '•••'}</p>
          <p className="m-0 mt-3 text-lg font-extrabold leading-snug">Job done?</p>
          <p className="m-0 mt-1 text-muted">
            This ends live tracking and sends the customer one WhatsApp asking for a Google review.
          </p>
        </div>
      );
      form = (
        <form method="post" action={`/api/queue/${id}/done`} className="m-0 mt-auto pt-8">
          <input type="hidden" name="e" value={e ?? ''} />
          <input type="hidden" name="sig" value={sig ?? ''} />
          <button type="submit" className={`${SOLID_BUTTON} bg-brand-strong`}>
            {label}
          </button>
        </form>
      );
    } else if (entry.status !== 'open') {
      tone = 'muted';
      glyph = <CheckGlyph />;
      content = <p className="m-0 text-xl font-extrabold leading-snug">{closedText(entry)}</p>;
    } else {
      tone = action === 'called' ? 'ok' : 'info';
      glyph = <CheckGlyph />;
      content = (
        <div className="rounded-2xl bg-surface px-5 py-4">
          <p className="m-0 text-sm text-muted">Request from</p>
          <p className="m-0 text-[1.75rem] font-extrabold leading-tight [font-variant-numeric:tabular-nums]">{entry.masked ?? '•••'}</p>
          {entry.createdAt ? <p className="m-0 mt-1 text-muted">Received {time(entry.createdAt)}</p> : null}
          <p className="m-0 mt-3 text-lg font-extrabold leading-snug">{label}?</p>
        </div>
      );
      form = (
        <form method="post" action={`/api/queue/${id}/${action}`} className="m-0 mt-auto pt-8">
          <input type="hidden" name="sig" value={sig ?? ''} />
          <button type="submit" className={`${SOLID_BUTTON} ${action === 'called' ? 'bg-brand-strong' : 'bg-ink'}`}>
            {label}
          </button>
        </form>
      );
    }
  }

  return (
    <main id="main" className={PAGE_MAIN}>
      <h1 className="m-0 text-sm uppercase tracking-widest text-muted">Dispatch</h1>
      <div className="mt-3 flex items-start gap-4" aria-live="polite">
        {!form && <StatusBadge tone={tone}>{glyph}</StatusBadge>}
        <div className="min-w-0 flex-1 self-center">{content}</div>
      </div>
      {form}
      {doneHref ? (
        <a href={doneHref} className={`${SOLID_BUTTON} mt-8 inline-flex items-center justify-center bg-brand-strong no-underline`}>
          {LABEL.done}
        </a>
      ) : null}
      {trackHref ? (
        <a
          href={trackHref}
          className="mt-6 inline-flex min-h-12 items-center font-extrabold text-brand-strong underline underline-offset-4"
        >
          Start live tracking (driver + customer links)
        </a>
      ) : null}
      <p className="m-0 mt-8 flex flex-wrap items-center gap-x-2 text-sm text-muted">
        <span>{site.name}</span>
        <a href={`tel:${site.phone.e164}`} className="inline-flex min-h-12 items-center font-extrabold text-ink underline underline-offset-4">
          {site.phone.display}
        </a>
      </p>
    </main>
  );
}
