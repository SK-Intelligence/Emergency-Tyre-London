import Image from 'next/image';
import { OUTLINE_BUTTON } from '@/components/cta/styles';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { PhoneLine } from '@/components/cta/PhoneLine';
import { QuickHelpLauncher } from '@/components/quick-help/QuickHelpLauncher';
import { claim } from '@/lib/claims';
import { homeMeta } from '@/lib/routes';
import { TrustTiles } from './TrustTiles';

export function Hero() {
  return (
    <section aria-labelledby="hero-h1" className="mx-auto max-w-6xl px-4 pb-6 pt-6 md:pt-12">
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] md:items-center md:gap-10">
        <div className="md:max-w-3xl">
          <h1 id="hero-h1" className="m-0 break-words text-[2.125rem] leading-[1.08] tracking-tight md:text-6xl">
            {homeMeta.h1}
          </h1>
          <p className="mb-5 mt-3 text-[1.0625rem] text-muted md:text-xl">
            Flat or blown tyre? We come to you, anywhere in London. {claim('dispatchMinutes', 'hero')} {claim('londonArrival', 'home')}
          </p>
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
            <CallNowButton className="md:shrink-0" />
            <PhoneLine />
          </div>
          <div className="mt-3">
            <QuickHelpLauncher source="/" variant="outline" className={OUTLINE_BUTTON} />
          <p className="mb-0 mt-2 text-[0.9375rem] text-muted">
            No answer, or can&apos;t talk? Request a callback and a dispatcher rings you back. Four quick questions.
          </p>
          </div>
        </div>
        <Image
          src="/images/mobile-tyre-fitting-van.webp"
          width={1200}
          height={900}
          alt="247 Emergency Tyres London mobile tyre fitting van"
          priority
          sizes="(min-width: 768px) 416px, 100vw"
          className="mt-5 aspect-[4/3] h-auto w-full rounded-2xl object-cover md:mt-0"
        />
      </div>
      <TrustTiles />
    </section>
  );
}
