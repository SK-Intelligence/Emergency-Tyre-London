import { OUTLINE_BUTTON } from '@/components/cta/styles';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { PhoneLine } from '@/components/cta/PhoneLine';
import { QuickHelpLauncher } from '@/components/quick-help/QuickHelpLauncher';

/** Closing call-to-action after the page content. `source` = the page path. */
export function PageCta({ source, heading = 'Need a tyre fitted now?' }: { source: string; heading?: string }) {
  return (
    <section aria-label={heading} className="rounded-2xl bg-surface p-5 md:p-8">
      <h2 className="m-0 mb-3 text-[1.5rem] md:text-3xl">{heading}</h2>
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
        <CallNowButton className="md:shrink-0" />
        <PhoneLine />
      </div>
      <div className="mt-3">
        <QuickHelpLauncher source={source} variant="outline" className={OUTLINE_BUTTON} />
      </div>
    </section>
  );
}
