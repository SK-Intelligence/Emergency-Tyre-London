// Driver page: /drive/[id]?e=&sig= (track-drive signature). noindex, no-store, no-referrer.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PAGE_MAIN } from '@/components/callback/ui';
import { DriverShare } from '@/components/tracking/DriverShare';
import { isRequestId } from '@/lib/queue';
import { sign, trackQuery, verifyTrack } from '@/lib/sign';
import { TRACK } from '@/lib/tracking';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Share your location',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : null);

export default async function DrivePage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!isRequestId(id)) notFound();
  const sp = await searchParams;
  const e = one(sp.e);
  const valid = verifyTrack('track-drive', id, e, one(sp.sig));

  return (
    <main id="main" className={PAGE_MAIN}>
      <p className="m-0 text-sm uppercase tracking-widest text-muted">Driver</p>
      <h1 className="m-0 mt-1 text-[1.75rem] font-extrabold leading-tight">Share your location with the customer</h1>
      {valid ? (
        <DriverShare
          id={id}
          query={trackQuery('track-drive', id, Number(e))}
          intervalMs={TRACK.intervalMs}
          // The driver link may finish the job: a done signature, minted only behind a valid drive link.
          doneSig={sign('done', id)}
        />
      ) : (
        <p className="m-0 mt-4 rounded-xl border-2 border-warn-ink bg-warn-bg px-4 py-3 font-extrabold text-warn-ink">
          This link isn&apos;t valid or has expired. Ask dispatch for a new one.
        </p>
      )}
    </main>
  );
}
