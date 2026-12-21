import { CallNowButton } from '@/components/cta/CallNowButton';
import { PhoneLine } from '@/components/cta/PhoneLine';
import { Eyebrow, HeroFrame, HeroTitle, type HeroBase } from '@/components/content/heroes/parts';
import { TyreSizeSteps } from './TyreSizeSteps';

/**
 * /find-my-tyre-size: task-led. The first screen is the finder itself, three numbered cards on the dark band
 * (quickest way first), not a sidewall decoder (the guide's hero) or the home van. Call sits straight after
 * the steps, for the moment the customer has the size in hand.
 */
export function FinderHero({ base }: { base: HeroBase }) {
  return (
    <HeroFrame base={base}>
      <div className="md:max-w-3xl">
        <HeroTitle base={base} size="md" eyebrow={<Eyebrow tone="hazard">Finder · quickest way first</Eyebrow>} />
      </div>
      <div className="mt-5 md:mt-8">
        <TyreSizeSteps variant="page" headingLevel={2} eagerPhoto />
      </div>
      <div className="mt-4 border-t border-white/15 pt-5 md:mt-6">
        <p className="m-0 mb-3 text-[1.0625rem] font-bold text-white">Got it? Read it out to us on the call.</p>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
          <CallNowButton className="md:shrink-0" price />
          <PhoneLine className="hidden md:block" />
        </div>
      </div>
    </HeroFrame>
  );
}
