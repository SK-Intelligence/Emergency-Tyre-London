import type { Metadata } from 'next';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { PhoneLine } from '@/components/cta/PhoneLine';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false, follow: false } };

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-10 md:max-w-3xl md:py-16">
      <h1 className="m-0 text-[2rem] leading-tight md:text-5xl">We can&apos;t find that page</h1>
      <p className="mb-6 mt-3 text-[1.0625rem] text-muted">
        If you need a tyre fitted right now, don&apos;t search for it. Just call.
      </p>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
        <CallNowButton price />
        <PhoneLine />
      </div>
      <p className="mt-6">
        <a href="/" className="inline-flex min-h-12 items-center font-extrabold underline underline-offset-4">Back to the homepage</a>
      </p>
    </main>
  );
}
