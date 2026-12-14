// Dispatcher tracking page: /q/[id]/track?e=&sig= (track-drive signature). Shows the driver link and
// the customer's view link. GET never mutates. Under /q/: noindex, no-referrer, no-store.
import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { PAGE_MAIN } from '@/components/callback/ui';
import { DispatchShare } from '@/components/tracking/DispatchShare';
import { site } from '@/lib/config';
import { publicLinkBase } from '@/lib/delivery';
import { errName, log } from '@/lib/log';
import { extendForJob, isRequestId } from '@/lib/queue';
import { redisConfigured } from '@/lib/redis';
import { trackQuery, verifyTrack } from '@/lib/sign';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Live tracking links',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const one = (v: string | string[] | undefined) => (typeof v === 'string' ? v : null);

export default async function TrackLinksPage({ params, searchParams }: Props) {
  const { id } = await params;
  if (!isRequestId(id)) notFound();
  const sp = await searchParams;
  const e = one(sp.e);
  const valid = verifyTrack('track-drive', id, e, one(sp.sig));

  let body: React.ReactNode;
  if (!valid) {
    body = (
      <p className="m-0 mt-4 rounded-xl border-2 border-warn-ink bg-warn-bg px-4 py-3 font-extrabold text-warn-ink">
        This tracking link isn&apos;t valid or has expired. Use the link in the latest alert.
      </p>
    );
  } else {
    const h = await headers();
    const proto = h.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'https';
    const base = publicLinkBase(`${proto}://${h.get('host') ?? new URL(site.domain).host}`).replace(/\/$/, '');
    const exp = Number(e);
    // Driver links are issued here: keep the job's record until they expire (extend-only).
    if (redisConfigured())
      await extendForJob(id, Date.now(), AbortSignal.timeout(site.queue.redisTimeoutMs)).catch((err: unknown) =>
        log('queue_extend_unavailable', { requestId: id, err: errName(err) }),
      );
    body = (
      <DispatchShare
        brand={site.name}
        driverUrl={`${base}/drive/${id}?${trackQuery('track-drive', id, exp)}`}
        viewUrl={`${base}/track/${id}?${trackQuery('track-view', id, exp)}`}
        endUrl={`/api/track/${id}/end?${trackQuery('track-drive', id, exp)}`}
      />
    );
  }

  return (
    <main id="main" className={PAGE_MAIN}>
      <p className="m-0 text-sm uppercase tracking-widest text-muted">Dispatch</p>
      <h1 className="m-0 mt-1 text-[1.75rem] font-extrabold leading-tight">Live tracking</h1>
      {body}
    </main>
  );
}
