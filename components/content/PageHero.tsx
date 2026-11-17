import { OUTLINE_BUTTON } from '@/components/cta/styles';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { PhoneLine } from '@/components/cta/PhoneLine';
import { linkPhones } from './linkPhones';
import { QuickHelpLauncher } from '@/components/quick-help/QuickHelpLauncher';

/** Hero for service/area pages: one H1, intro, Call now + callback. `source` = the page path. */
export function PageHero({ h1, intro, source }: { h1: string; intro: string; source: string }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-6 pt-4 md:pt-8">
      <div className="md:max-w-3xl">
        <h1 className="m-0 text-[2rem] leading-[1.1] tracking-tight md:text-5xl">{h1}</h1>
        <p className="mb-5 mt-3 text-[1.0625rem] text-muted md:text-xl">{linkPhones(intro)}</p>
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
          <CallNowButton className="md:shrink-0" />
          <PhoneLine />
        </div>
        <div className="mt-3">
          <QuickHelpLauncher source={source} variant="outline" className={OUTLINE_BUTTON} />
        <p className="mb-0 mt-2 text-[0.9375rem] text-muted">
          No answer, or can&apos;t talk? Request a callback and a dispatcher rings you back. Four quick questions.
        </p>
        </div>
      </div>
    </section>
  );
}
