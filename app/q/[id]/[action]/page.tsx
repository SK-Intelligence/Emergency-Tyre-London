// Dispatcher confirm page for signed links (plan §5 Lane C). GET never mutates: the one button POSTs.
// noindex, no-store (force-dynamic), no-referrer (meta here + header via next.config for /q/*).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ActionLink, DoneIcon, StarIcon, TrackIcon } from '@/app/q/ActionLink';
import { AskLocation } from '@/app/q/AskLocation';
import { ReviewSend } from '@/app/q/ReviewSend';
import { CheckGlyph, PAGE_MAIN, SOLID_BUTTON, StatusBadge } from '@/components/callback/ui';
import { site } from '@/lib/config';
import { formatReceived } from '@/lib/delivery/alert';
import { type EntryInfo, getEntry, getReviewFlag, isRequestId } from '@/lib/queue';
import { redisConfigured } from '@/lib/redis';
import { openedAt } from '@/lib/review';
import {
  REVIEW_LINK_TTL_MS,
  TRACK_LINK_TTL_MS,
  type SignedAction,
  doneExpiry,
  doneQuery,
  isSignedAction,
  reviewAnyPath,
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

/** Short: the job alert has no date we can anchor to once the record is gone. */
const TYPED_REVIEW_TTL_MS = 60 * 60 * 1000;

/** "14:05" today, "14:05 Sat 26 Dec" for an older job. */
function time(ts: number | null): string {
  if (!ts) return '';
  const at = formatReceived(ts);
  const [clock, ...day] = at.split(' ');
  return formatReceived(Date.now()).endsWith(day.join(' ')) ? clock : at;
}

function closedText(e: EntryInfo): string {
  const at = e.markedAt ? ` at ${time(e.markedAt)}` : '';
  if (e.status === 'called') return `Already marked as called${at}.`;
  if (e.status === 'cancelled')
    return e.by === 'customer'
      ? `The customer cancelled this request${at} (they may have called you directly).`
      : `Already closed as no answer / cancelled${at}.`;
  return "We no longer hold this job, so it can't be marked. The customer's number is still in the alert.";
}

export default async function ConfirmPage({ params, searchParams }: Props) {
  const { id, action } = await params;
  if (!isRequestId(id) || !isSignedAction(action)) notFound();
  const sp = await searchParams;
  const sig = typeof sp.sig === 'string' ? sp.sig : null;
  const e = typeof sp.e === 'string' ? sp.e : null;
  const valid = action === 'done' ? verifyDone(id, e, sig) : verify(action, id, sig);
  const label = LABEL[action];
  // Set when Redis failed mid-tap: say so and offer the button again.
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
  // Called page only (the dispatcher's own link; drivers get the done / drive links): the page for customers
  // who rang directly. Expiry is anchored to the job, so re-opening an old alert can't extend it.
  let reviewAnyHref: string | null = null;
  // Dispatcher's links only, once the job is done (or the customer cancelled, often by ringing instead): the review
  // request, or the page to type a number when we hold none.
  let reviewLabel: string | null = null;
  let typedReviewHref: string | null = null;
  // Called page, job open or called: a WhatsApp message asking the customer to send their location.
  let askLocation = false;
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
    askLocation = action === 'called' && (entry?.status === 'open' || entry?.status === 'called');
    if (entry && action === 'called' && entry.status === 'called' && entry.createdAt && doneExpiry(entry.createdAt) > Date.now())
      doneHref = `/q/${id}/done?${doneQuery(id, doneExpiry(entry.createdAt))}`;
    if (entry && action === 'called' && entry.status === 'called' && entry.createdAt && entry.createdAt + REVIEW_LINK_TTL_MS > Date.now())
      reviewAnyHref = reviewAnyPath(entry.createdAt + REVIEW_LINK_TTL_MS);
    // The driver's done link ends with their 12-hour drive link; only the dispatcher's lasts the job's life.
    const dispatcher = action === 'called' || (action === 'done' && !!entry?.createdAt && Number(e) === doneExpiry(entry.createdAt));
    let sentNote: string | null = null;
    if (entry && dispatcher && (entry.status === 'done' || (entry.status === 'cancelled' && entry.by === 'customer'))) {
      const flag = await getReviewFlag(id, AbortSignal.timeout(site.queue.redisTimeoutMs)).catch(() => null);
      const opened = openedAt(flag);
      if (flag === 'sent') sentNote = 'A review request was already sent for this job.';
      else if (!entry.canMessage) typedReviewHref = reviewAnyPath(Date.now() + TYPED_REVIEW_TTL_MS);
      else reviewLabel = opened ? 'Open the review request again' : 'Send review request';
      if (opened) sentNote = `Review request opened in WhatsApp at ${time(opened)}. If you pressed send, you're finished.`;
    }
    if (action === 'called' && entry?.status === 'expired') typedReviewHref = reviewAnyPath(Date.now() + TYPED_REVIEW_TTL_MS);
    if (!entry) {
      tone = 'bad';
      content = <p className={warn}>The queue isn&apos;t answering right now. Please try again in a minute.</p>;
    } else if (entry.status === 'done') {
      tone = 'ok';
      glyph = <CheckGlyph />;
      content = (
        <>
          <p className="m-0 text-xl font-extrabold leading-snug" data-testid="job-done">
            {dispatcher ? 'This job is marked done.' : 'Job done. Thanks, there is nothing else to do.'}
          </p>
          {sentNote ? <p className="m-0 mt-2 text-muted">{sentNote}</p> : null}
        </>
      );
    } else if (action === 'done' && entry.status !== 'open' && entry.status !== 'called') {
      tone = 'muted';
      content = (
        <p className="m-0 text-xl font-extrabold leading-snug">
          {entry.status === 'cancelled' ? 'This request was cancelled' : 'This request is no longer active'}.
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
            {dispatcher && entry.canMessage ? 'This ends live tracking and opens WhatsApp with a review request for the customer.' : 'This ends live tracking.'}
          </p>
        </div>
      );
      form =
        dispatcher && entry.canMessage ? (
          <ReviewSend id={id} label={LABEL.done} className="m-0 mt-auto pt-8" />
        ) : (
          <form method="post" action={`/api/queue/${id}/done`} className="m-0 mt-auto pt-8">
            <input type="hidden" name="e" value={e ?? ''} />
            <input type="hidden" name="sig" value={sig ?? ''} />
            <button type="submit" className={`${SOLID_BUTTON} bg-brand-strong`}>
              Job done
            </button>
          </form>
        );
    } else if (entry.status !== 'open') {
      tone = 'muted';
      glyph = <CheckGlyph />;
      content = (
        <>
          <p className="m-0 text-xl font-extrabold leading-snug">{closedText(entry)}</p>
          {sentNote ? <p className="m-0 mt-2 text-muted">{sentNote}</p> : null}
        </>
      );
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
        <form method="post" action={`/api/queue/${id}/${action}`} className={`m-0 ${trackHref || askLocation ? 'pt-6' : 'mt-auto pt-8'}`}>
          <input type="hidden" name="sig" value={sig ?? ''} />
          <button type="submit" className={`${SOLID_BUTTON} inline-flex min-h-16 items-center justify-center gap-3 ${action === 'called' ? 'bg-brand-strong' : 'bg-ink'}`}>
            {action === 'called' ? <DoneIcon /> : null}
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
      {doneHref || trackHref || askLocation ? (
        <div className={`flex flex-col gap-3 ${form ? 'mt-3' : 'mt-6'}`}>
          {doneHref ? (
            <ActionLink href={doneHref} variant="primary" icon={<DoneIcon />} label={LABEL.done} hint="You confirm on the next screen." />
          ) : null}
          {trackHref ? (
            <ActionLink href={trackHref} icon={<TrackIcon />} label="Start live tracking" hint="Share the fitter's map with the customer." />
          ) : null}
          {askLocation ? <AskLocation /> : null}
        </div>
      ) : null}
      {!form && retry && tone !== 'bad' ? (
        <p className={`${warn} mt-4`} role="alert">
          The queue isn&apos;t answering right now. Please try again in a minute.
        </p>
      ) : null}
      {reviewLabel ? <ReviewSend id={id} label={reviewLabel} /> : null}
      {typedReviewHref ? (
        <div className="mt-6">
          <ActionLink href={typedReviewHref} icon={<StarIcon />} label="Send a review request" hint="If you did the job and haven't asked them yet. Type the number from the alert." />
        </div>
      ) : null}
      {reviewAnyHref ? (
        <section aria-labelledby="other-customer" className="mt-8 border-t-2 border-line pt-4">
          <h2 id="other-customer" className="m-0 mb-3 text-sm uppercase tracking-widest text-muted">A different customer</h2>
          <ActionLink href={reviewAnyHref} icon={<StarIcon />} label="Review request for someone who rang" />
        </section>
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
