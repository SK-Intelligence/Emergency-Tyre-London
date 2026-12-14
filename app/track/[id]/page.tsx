// Customer's private tracking page: /track/[id]?e=&sig= (track-view signature: read only).
// noindex, no-store. Referrer: the site default (origin only cross-site), which the OSM tile
// servers require; the signed query string never leaves the site.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { OutlineCall, PAGE_MAIN } from '@/components/callback/ui';
import { TrackView } from '@/components/tracking/TrackView';
import { isRequestId } from '@/lib/queue';
import { trackQuery, verifyTrack } from '@/lib/sign';
import { TRACK } from '@/lib/tracking';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Track your technician',
  robots: { index: false, follow: false },
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : null);

export default async function TrackPage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!isRequestId(id)) notFound();
  const sp = await searchParams;
  const e = one(sp.e);
  const valid = verifyTrack('track-view', id, e, one(sp.sig));

  return (
    <main id="main" className={PAGE_MAIN}>
      <h1 className="m-0 text-[1.75rem] font-extrabold leading-tight">Track your technician</h1>
      {valid ? (
        <TrackView id={id} query={trackQuery('track-view', id, Number(e))} intervalMs={TRACK.intervalMs} />
      ) : (
        <p className="m-0 mt-4 text-xl font-extrabold leading-snug" data-testid="track-state" data-state="expired">
          This tracking link has expired or isn&apos;t valid.
        </p>
      )}
      <OutlineCall label="Call us" className="mt-6" />
      <p className="m-0 mt-4 text-sm text-muted">
        Location is shared only during your job and deleted when it ends. Your own location, if you choose to show it, stays on
        your phone. Map tiles come from OpenStreetMap, which sees your IP address and the map area you are viewing.
      </p>
    </main>
  );
}
