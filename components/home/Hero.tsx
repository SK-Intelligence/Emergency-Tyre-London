import Image from 'next/image';
import { OUTLINE_BUTTON } from '@/components/cta/styles';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { PhoneLine } from '@/components/cta/PhoneLine';
import { QuickHelpLauncher } from '@/components/quick-help/QuickHelpLauncher';
import { claim } from '@/lib/claims';
import { homeMeta } from '@/lib/routes';
import { PaymentRow, PriceFromPill, TrustTicks, TrustTiles } from './TrustTiles';
import { HERO_VAN_MOBILE } from './heroVanMobile';

export function Hero() {
  return (
    <>
      <section aria-labelledby="hero-h1" className="relative isolate overflow-hidden bg-[#111]">
        {/* eslint-disable-next-line @next/next/no-img-element -- inline data URI, painted with the HTML on phones */}
        <img
          src={HERO_VAN_MOBILE}
          alt=""
          aria-hidden="true"
          width={150}
          height={200}
          className="absolute inset-0 -z-20 h-full w-full object-cover md:hidden"
        />
        <Image
          src="/images/hero-van-bg.webp"
          alt="247 Emergency Tyres London mobile tyre fitting van"
          fill
          unoptimized
          loading="lazy"
          className="-z-20 hidden object-cover object-[65%_center] md:block"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-black/45 to-black/75 md:bg-gradient-to-r md:from-black/85 md:via-black/70 md:to-black/30"
        />
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-6 text-white md:pb-16 md:pt-14 [&_.phone-line]:text-white/85 [&_.phone-line_a]:text-white">
          <div className="md:max-w-3xl">
            <h1 id="hero-h1" className="m-0 break-words text-[2.125rem] leading-[1.08] tracking-tight text-white md:text-6xl">
              {homeMeta.h1}
            </h1>
            <p className="mb-5 mt-3 text-[1.0625rem] text-white/90 md:text-xl">
              Flat or blown tyre? We come to you, anywhere in London. {claim('dispatchMinutes', 'hero')} {claim('londonArrival', 'home')}
            </p>
            <PriceFromPill />
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
              <CallNowButton className="md:shrink-0" />
              <PhoneLine />
            </div>
            <div className="mt-3">
              <QuickHelpLauncher source="/" variant="outline" className={OUTLINE_BUTTON} />
              <p className="mb-0 mt-2 text-[0.9375rem] text-white/85">
                No answer, or can&apos;t talk? Request a callback and a dispatcher rings you back. Four quick questions.
              </p>
            </div>
            <TrustTiles />
            <TrustTicks />
            <PaymentRow />
          </div>
        </div>
      </section>
    </>
  );
}
