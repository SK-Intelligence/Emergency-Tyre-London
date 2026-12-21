// /send-location: a private page the dispatcher can paste into a reply ("send us your pin").
// noindex (metadata + X-Robots-Tag in next.config.ts), not in allPages, so no GA tag loads here.
import type { Metadata } from 'next';
import { PriceStrip } from '@/components/home/TrustTiles';
import { OutlineCall, PAGE_MAIN } from '@/components/callback/ui';
import { SendLocation } from '@/components/send-location/SendLocation';

export const metadata: Metadata = {
  title: 'Send your location to the team',
  description: 'Share where the car is so our dispatcher can ring you and send a fitter.',
  robots: { index: false, follow: false },
  // same-origin: the callback POST keeps its same-origin Referer; nothing goes to another site.
  referrer: 'same-origin',
  alternates: { canonical: null },
};

export default function SendLocationPage() {
  return (
    <main id="main" className={PAGE_MAIN}>
      <PriceStrip tone="dark" className="mb-3" />
      <h1 className="m-0 text-[1.75rem] leading-tight">Send your location to the team</h1>
      <p className="mb-4 mt-2 text-muted">Share where the car is and leave your mobile. A dispatcher will ring you. If it&apos;s urgent, calling is fastest.</p>
      <OutlineCall label="Call now" />
      <SendLocation />
    </main>
  );
}
