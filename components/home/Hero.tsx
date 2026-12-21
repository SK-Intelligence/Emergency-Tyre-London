import { OUTLINE_BUTTON } from '@/components/cta/styles';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { WhatsAppButton } from '@/components/cta/WhatsAppButton';
import { PhoneLine } from '@/components/cta/PhoneLine';
import { TEAM_NOTE } from '@/components/cta/copy';
import { QuickHelpLauncher } from '@/components/quick-help/QuickHelpLauncher';
import { claim } from '@/lib/claims';
import { homeMeta } from '@/lib/routes';
import { PaymentRow, PriceFromPill, TrustTicks, TrustTiles } from './TrustTiles';
import { RatingBadge } from './RatingBadge';
import { HERO_VAN_MOBILE } from './heroVanMobile';

export function Hero() {
  return (
    <>
      <section data-cta="hero" aria-labelledby="hero-h1" className="relative isolate overflow-hidden bg-[#111]">
        {/* Phones paint the inline data URI and fetch nothing; from 768px the
            browser picks one pre-encoded 1024w file (native width, no upscale, not run through the image optimiser). */}
        <picture>
          <source media="(min-width: 768px)" type="image/avif" srcSet="/images/hero-van-bg-1024.avif" />
          <source media="(min-width: 768px)" type="image/webp" srcSet="/images/hero-van-bg-1024.webp" />
          <img
            src={HERO_VAN_MOBILE}
            alt="247 Emergency Tyres London mobile tyre fitting van"
            width={200}
            height={150}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-x-0 top-0 -z-20 aspect-[4/3] h-auto w-full object-cover md:inset-0 md:aspect-auto md:h-full md:object-[65%_center]"
          />
        </picture>
        {/* Phone: whole van across the top, fading into the dark hero under the headline. */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 aspect-[4/3] w-full bg-gradient-to-b from-black/5 via-black/35 to-[#111] md:hidden" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 hidden md:block md:bg-gradient-to-r md:from-black/85 md:via-black/70 md:to-black/30"
        />
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-4 text-white md:pb-16 md:pt-14 dark-band [&_.phone-line]:text-white/85 [&_.phone-line_a]:text-white">
          <div className="md:max-w-3xl">
            {/* Phone: the Google rating rides over the van where the headline used to start, and the price pill
                sits under the actions, so Call, Message and WhatsApp all clear the fixed call bar on 659px-tall
                screens (iPhone 13/15) instead of sitting half under it. */}
            <RatingBadge className="mb-3 md:mb-5" />
            <h1 id="hero-h1" className="m-0 break-words text-[2.125rem] leading-[1.08] tracking-tight text-white md:text-6xl">
              {homeMeta.h1}
            </h1>
            <p className="mb-4 mt-3 text-[1.0625rem] text-white/90 md:mb-5 md:text-xl">
              Flat or blown tyre? We come to you in London and on the M25 or M4 where we can safely fit. {claim('dispatchMinutes', 'hero')} {claim('londonArrival', 'home')}
            </p>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
              <CallNowButton className="md:shrink-0" price />
              <PhoneLine className="hidden md:block" />
            </div>
            <div className="mt-3">
              <QuickHelpLauncher source="/" variant="outline" className={OUTLINE_BUTTON} />
              <WhatsAppButton variant="link" className="mt-3" />
              <p className="mb-0 mt-2 text-[0.9375rem] text-white/85">
                {TEAM_NOTE}
              </p>
            </div>
            <div className="mt-5">
              <PriceFromPill />
            </div>
            <TrustTiles londonArrival />
            <TrustTicks />
            <PaymentRow />
          </div>
        </div>
      </section>
    </>
  );
}
