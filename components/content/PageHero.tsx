import Image from 'next/image';
import { OUTLINE_BUTTON } from '@/components/cta/styles';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { PhoneLine } from '@/components/cta/PhoneLine';
import { WhatsAppButton } from '@/components/cta/WhatsAppButton';
import { HERO_VAN_MOBILE } from '@/components/home/heroVanMobile';
import { PriceFromPill, TrustTicks, TrustTiles } from '@/components/home/TrustTiles';
import { QuickHelpLauncher } from '@/components/quick-help/QuickHelpLauncher';
import { linkPhones } from './linkPhones';

/** Class hooks shared with the home hero: white phone line and links; `.dark-band` gives a white focus ring (globals.css). */
export const DARK_BAND =
  'dark-band text-white [&_.phone-line]:text-white/85 [&_.phone-line_a]:text-white [&_p_a:not(.call-now):not(.cant-talk)]:text-white';

/**
 * Dark hero for every inner page, same treatment as the home hero: the tiny inlined van backdrop on
 * phones (no extra request, so the headline stays the mobile LCP element), the lazy desktop van, white
 * H1, short lede, £ pill, Call now + callback + WhatsApp, then the owner-confirmed stat tiles and ticks.
 * `lede` is the hero copy (the rest of the intro is rendered in the body). `source` = the page path.
 */
export function PageHero({
  h1,
  lede,
  source,
  breadcrumbs,
  londonArrivalTile = false,
}: {
  h1: string;
  lede: string;
  source: string;
  breadcrumbs?: React.ReactNode;
  /** Show the London-arrival stat tile. Only Greater London area pages opt in. */
  londonArrivalTile?: boolean;
}) {
  return (
    <section aria-labelledby="page-h1" className={`relative isolate overflow-hidden bg-[#111] ${DARK_BAND}`}>
      {breadcrumbs}
      <div className="relative isolate">
        {/* Phone: the home van backdrop, clipped to its top two-thirds (50vw) so its LCP size stays below the
            headline's even on pages with a one-line lede. Clipping, not object-fit: LCP measures the visible box. */}
        <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-20 h-[50vw] overflow-hidden md:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- inline data URI, painted with the HTML on phones */}
          <img src={HERO_VAN_MOBILE} alt="" width={200} height={150} className="block aspect-[4/3] h-auto w-full object-cover" />
        </div>
        <Image
          src="/images/hero-van-bg.webp"
          alt=""
          aria-hidden="true"
          fill
          unoptimized
          loading="lazy"
          className="-z-20 hidden object-cover object-[65%_center] md:block"
        />
        <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 h-[50vw] w-full bg-[linear-gradient(to_bottom,rgb(0_0_0/0.3)_0%,rgb(0_0_0/0.7)_40%,#111_100%)] md:hidden" />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 hidden md:block md:bg-gradient-to-r md:from-black/90 md:via-black/75 md:to-black/35"
        />
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-[21vw] md:pb-14 md:pt-12">
          <div className="md:max-w-3xl">
            <h1 id="page-h1" className="m-0 break-words text-[2.125rem] leading-[1.08] tracking-tight text-white [text-shadow:0_2px_14px_rgb(0_0_0/0.7)] md:text-5xl lg:text-6xl">
              {h1}
            </h1>
            <p className="mb-4 mt-3 text-[1.0625rem] text-white/90 md:mb-5 md:text-xl">{linkPhones(lede)}</p>
            <PriceFromPill />
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
              <CallNowButton className="md:shrink-0" />
              <PhoneLine className="hidden md:block" />
            </div>
            <div className="mt-3">
              <QuickHelpLauncher source={source} variant="outline" className={OUTLINE_BUTTON} />
              <WhatsAppButton variant="link" className="mt-3" />
              <p className="mb-0 mt-2 text-[0.9375rem] text-white/85">
                No answer, or can&apos;t talk? Request a callback and a dispatcher rings you back. Four quick questions.
              </p>
            </div>
            <TrustTiles londonArrival={londonArrivalTile} />
            <TrustTicks />
          </div>
        </div>
      </div>
    </section>
  );
}
