import { OUTLINE_BUTTON } from '@/components/cta/styles';
import { TEAM_NOTE } from '@/components/cta/copy';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { PhoneLine } from '@/components/cta/PhoneLine';
import { WhatsAppButton } from '@/components/cta/WhatsAppButton';
import { PriceFromPill } from '@/components/home/TrustTiles';
import { QuickHelpLauncher } from '@/components/quick-help/QuickHelpLauncher';
import { DARK_BAND } from './heroes/parts';

/** Closing call-to-action after the page content: a dark card in the hero's style. `source` = the page path. */
export function PageCta({ source, heading = 'Need a tyre fitted now?', pill = true }: { source: string; heading?: string; pill?: boolean }) {
  return (
    <section data-cta="page_cta" aria-label={heading} className={`rounded-2xl bg-[#111] p-5 md:p-8 ${DARK_BAND}`}>
      <h2 className="m-0 mb-3 text-[1.5rem] text-white md:text-3xl">{heading}</h2>
      {pill ? <PriceFromPill /> : null}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
        <CallNowButton className="md:shrink-0" />
        <PhoneLine />
      </div>
      <div className="mt-3">
        <QuickHelpLauncher source={source} variant="outline" className={OUTLINE_BUTTON} />
        <WhatsAppButton variant="link" className="mt-3" />
        <p className="mb-0 mt-2 text-[0.9375rem] text-white/85">{TEAM_NOTE}</p>
      </div>
    </section>
  );
}
