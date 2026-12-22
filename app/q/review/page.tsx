// Dispatcher page: send the review request to a customer who rang directly (no job record).
// Opened from the "Mark as called" page and bookmarked. GET never sends: the one button POSTs.
// Under /q/: noindex, no-referrer, no-store.
import type { Metadata } from 'next';
import { AskLocation } from '@/app/q/AskLocation';
import { ReviewFallback } from '@/app/q/ReviewFallback';
import { PAGE_MAIN, SOLID_BUTTON } from '@/components/callback/ui';
import { PHONE_ERROR } from '@/lib/phone';
import { type ManualState, isManualState } from '@/lib/review-manual';
import { verifyReviewAny } from '@/lib/sign';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Send a review request',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

const RESULT: Record<ManualState, string> = {
  sent: 'Sent. The customer has been sent a WhatsApp asking for a Google review.',
  already_sent: 'Not sent again. This number already had a review request in the last 30 days.',
  sending: 'That request is being sent right now. No need to tap again.',
  unknown: "WhatsApp didn't confirm that one, so it may or may not have arrived. It won't be sent to this number again, to avoid messaging them twice.",
  failed: "The WhatsApp didn't go through. You can try this number again in 10 minutes.",
  limit: "That's the most review requests we send in one day. Try again tomorrow.",
  not_configured: "WhatsApp review requests aren't set up yet, so nothing was sent.",
  unavailable: "Nothing was sent. The system isn't answering right now, so please try again in a minute.",
  bad_number: `Nothing was sent. ${PHONE_ERROR}.`,
  not_confirmed: 'Nothing was sent. Tick the box to confirm the customer is happy to get a message.',
};
const FALLBACK: readonly ManualState[] = ['failed', 'limit', 'not_configured', 'unavailable'];

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ReviewRequestPage({ searchParams }: Props) {
  const sp = await searchParams;
  const e = typeof sp.e === 'string' ? sp.e : '';
  const sig = typeof sp.sig === 'string' ? sp.sig : '';
  const r = isManualState(sp.r) ? sp.r : null;

  if (!verifyReviewAny(e, sig))
    return (
      <main id="main" className={PAGE_MAIN}>
        <h1 className="m-0 text-2xl font-extrabold leading-tight">Send a review request</h1>
        <p className="m-0 mt-4 rounded-xl border-2 border-warn-ink bg-warn-bg px-4 py-3 font-extrabold text-warn-ink">
          This link has expired or isn&apos;t valid. Open the latest job alert, tap Mark as called, and use the link there.
        </p>
      </main>
    );

  return (
    <main id="main" className={PAGE_MAIN}>
      <h1 className="m-0 text-2xl font-extrabold leading-tight">Send a review request</h1>
      <p className="m-0 mt-2 text-muted">
        For customers who rang you. They get one WhatsApp with a link to leave a Google review. Send it to every customer, not only the happy ones, but never to anyone who has replied STOP or asked not to be messaged.
      </p>
      {r ? (
        <p
          role="status"
          data-testid="review-result"
          className={`m-0 mt-4 rounded-xl border-2 px-4 py-3 font-extrabold ${r === 'sent' ? 'border-ok bg-white text-ink' : 'border-warn-ink bg-warn-bg text-warn-ink'}`}
        >
          {RESULT[r]}
        </p>
      ) : null}
      {r && FALLBACK.includes(r) ? <ReviewFallback /> : null}
      <form method="post" action="/api/review-request" autoComplete="off" className="m-0 mt-6">
        <input type="hidden" name="e" value={e} />
        <input type="hidden" name="sig" value={sig} />
        <label htmlFor="phone" className="block font-extrabold">
          Customer&apos;s mobile number
        </label>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          required
          maxLength={20}
          className="mt-2 min-h-14 w-full rounded-xl border-2 border-ink bg-white px-4 text-xl font-extrabold text-ink"
        />
        <label className="mt-4 flex min-h-12 items-center gap-3">
          <input type="checkbox" name="ok" value="1" required className="h-6 w-6 shrink-0" />
          <span>The job is done, and I told the customer we&apos;d message them and they didn&apos;t object.</span>
        </label>
        <button type="submit" className={`${SOLID_BUTTON} mt-6 bg-brand-strong`}>
          Send review request
        </button>
      </form>
      <p className="m-0 mt-6 text-sm text-muted">
        Bookmark this page to use it after each job. Keep the link private: anyone who has it can send these messages. For website call-back requests, use Job done instead.
      </p>
      <section aria-labelledby="on-the-phone" className="mt-8 border-t-2 border-line pt-4">
        <h2 id="on-the-phone" className="m-0 mb-3 text-lg font-extrabold leading-tight">
          Customer on the phone and you need their location?
        </h2>
        <AskLocation />
      </section>
    </main>
  );
}
