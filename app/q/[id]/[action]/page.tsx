// Dispatcher confirm page for signed links (plan §5 Lane C). GET never mutates: the one button POSTs.
// noindex, no-store (force-dynamic), no-referrer (meta here + header via next.config for /q/*).
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { site } from '@/lib/config';
import { formatReceived } from '@/lib/delivery/alert';
import { type EntryInfo, getEntry, isRequestId } from '@/lib/queue';
import { redisConfigured } from '@/lib/redis';
import { isSignedAction, verify } from '@/lib/sign';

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

const time = (ts: number | null) => (ts ? formatReceived(ts).split(' ')[0] : '');

function closedText(e: EntryInfo): string {
  const at = e.markedAt ? ` at ${time(e.markedAt)}` : '';
  if (e.status === 'called') return `Already marked as called${at}.`;
  if (e.status === 'cancelled')
    return e.by === 'customer'
      ? `The customer cancelled this request${at} (they may have called you directly).`
      : `Already closed as no answer / cancelled${at}.`;
  return 'This request has expired.';
}

export default async function ConfirmPage({ params, searchParams }: Props) {
  const { id, action } = await params;
  if (!isRequestId(id) || !isSignedAction(action)) notFound();
  const sp = await searchParams;
  const sig = typeof sp.sig === 'string' ? sp.sig : null;
  const valid = verify(action, id, sig);
  const label = action === 'called' ? 'Mark as called' : 'Mark as no answer / cancel';

  let content: React.ReactNode;
  if (!valid) {
    content = <p className="text-muted">This link isn&apos;t valid. Use the buttons in the latest alert.</p>;
  } else if (!redisConfigured()) {
    content = <p className="text-muted">Queue not enabled — there&apos;s nothing to mark. Call the customer from the alert.</p>;
  } else {
    let entry: EntryInfo | null = null;
    try {
      entry = await getEntry(id, AbortSignal.timeout(site.queue.redisTimeoutMs));
    } catch {
      entry = null;
    }
    if (!entry) {
      content = <p className="text-muted">The queue isn&apos;t answering right now. Please try again in a minute.</p>;
    } else if (entry.status !== 'open') {
      content = <p className="text-lg font-extrabold">{closedText(entry)}</p>;
    } else {
      content = (
        <>
          <p className="text-lg">
            Request from <strong>{entry.masked ?? '•••'}</strong>
            {entry.createdAt ? `, ${time(entry.createdAt)}` : ''} — {label.toLowerCase()}?
          </p>
          <form method="post" action={`/api/queue/${id}/${action}`} className="sticky bottom-0 mt-8 bg-white pb-[calc(12px+var(--safe-b))] pt-3">
            <input type="hidden" name="sig" value={sig ?? ''} />
            <button
              type="submit"
              className="min-h-14 w-full rounded-2xl border-0 bg-brand-strong px-6 text-lg font-extrabold text-white"
            >
              {label}
            </button>
          </form>
        </>
      );
    }
  }

  return (
    <main id="main" className="mx-auto flex min-h-[70dvh] max-w-xl flex-col px-4 pb-6 pt-6">
      <h1 className="m-0 text-[1.5rem] leading-tight">Dispatch</h1>
      <div className="mt-4 flex-1" aria-live="polite">
        {content}
      </div>
      <p className="mt-8 text-sm text-muted">
        {site.name} ·{' '}
        <a href={`tel:${site.phone.e164}`} className="font-extrabold text-ink">
          {site.phone.display}
        </a>
      </p>
    </main>
  );
}
