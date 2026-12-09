import { TrustTiles } from '@/components/home/TrustTiles';
import { m25Ranges } from '@/content/m25';
import { safetyPage } from '@/content/pages';
import type { M25Entry } from '@/content/types';
import { m25Path } from '@/lib/routes';
import { Chip, Eyebrow, HeroActions, HeroFrame, HeroTitle, PhotoCard, WarningIcon, anchorId, type HeroBase } from './parts';
import { PHOTOS } from './photos';

const section = (heading: string) => safetyPage.sections.find((s) => s.heading === heading)?.points ?? [];

/**
 * The first things to do on a motorway, quoted from the safety guide (Highway Code rules 275–278): leave if
 * you can, live-lane rule, get out left, no roadside repair. Same wording as /safety, no new advice.
 */
function motorwayFirstSteps(): string[] {
  const left = section('On a motorway: go left');
  const smart = section('Smart motorways (no hard shoulder)');
  const liveLane = smart.find((p) => p.startsWith('If you are stuck in a live lane'));
  return [left[0], liveLane, left[3], left[5]].filter((p): p is string => Boolean(p));
}

/**
 * M25 hub and junction-range pages: safety-first. Hazard stripe and amber accent; the Highway Code steps sit
 * above the calls to action, then the junction chips. No arrival-time tile here (londonArrival stays off).
 */
export function MotorwayHero({ base, range, stepsHref }: { base: HeroBase; range?: M25Entry; stepsHref: string }) {
  const steps = motorwayFirstSteps();
  return (
    <HeroFrame base={base} texture="hazard">
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] md:gap-12">
        <div>
          <HeroTitle
            base={base}
            size="md"
            eyebrow={
              <Eyebrow tone="hazard" icon={<WarningIcon className="size-5 shrink-0 text-hazard" />}>
                Safety first{range ? ` · ${range.routeLabel}` : ''}
              </Eyebrow>
            }
          />
        </div>
        <aside
          aria-labelledby="first-steps-h2"
          className="mt-5 rounded-2xl border-2 border-hazard bg-black/50 p-4 md:row-span-3 md:mt-0 md:self-start md:p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <h2 id="first-steps-h2" className="m-0 text-[1.25rem] leading-tight text-hazard md:text-2xl">Before you book a tyre</h2>
            <PhotoCard {...PHOTOS.vanBlowout} sizes="(min-width: 768px) 96px, 64px" className="aspect-[3/4] w-16 shrink-0 md:w-24" />
          </div>
          <ol className="m-0 mt-3 list-none space-y-2.5 p-0 text-[0.9375rem] leading-snug">
            {steps.map((s, i) => (
              <li key={s} className="flex gap-3">
                <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-hazard text-[0.9375rem] font-extrabold text-[#111]">
                  {i + 1}
                </span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>
          <a href={stepsHref} className="mt-3 inline-flex min-h-11 items-center font-extrabold text-white underline underline-offset-4">
            Read the full safety steps
          </a>
        </aside>
        <div className="md:col-start-1">
          {range ? (
            <div className="mt-5">
              <p className="m-0 mb-2 text-[0.75rem] font-extrabold uppercase tracking-[0.12em] text-white/70">Junctions on this stretch</p>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {range.junctions.map((j) => (
                  <li key={j.number}>
                    <Chip tone="hazard">J{j.number}</Chip>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <nav aria-label="M25 junction ranges" className="mt-5">
              <p className="m-0 mb-2 text-[0.75rem] font-extrabold uppercase tracking-[0.12em] text-white/70">Pick your stretch</p>
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
                {m25Ranges.map((r) => (
                  <li key={r.slug}>
                    <Chip href={m25Path(r.slug)} tone="hazard">
                      J{r.junctions[0].number}–{r.junctions.at(-1)?.number} {r.routeLabel}
                    </Chip>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <HeroActions source={base.source} />
          <TrustTiles />
        </div>
      </div>
    </HeroFrame>
  );
}

/**
 * Safety guide: amber, but its own layout. The three things to do the moment a tyre bursts are the hero,
 * as big numbered blocks, with jump chips to the rest of the guide. Calls to action come after, trimmed.
 */
export function SafetyHero({ base }: { base: HeroBase }) {
  const [burst, ...rest] = safetyPage.sections;
  return (
    <HeroFrame base={base} texture="hazard">
      <div className="md:max-w-4xl">
        <HeroTitle base={base} size="md" eyebrow={<Eyebrow tone="hazard" icon={<WarningIcon className="size-5 shrink-0 text-hazard" />}>Highway Code · rules 275–278</Eyebrow>} />
      </div>
      {burst ? (
        <section aria-labelledby="burst-h2" className="mt-6">
          <h2 id="burst-h2" className="m-0 mb-3 text-[1.25rem] text-hazard md:text-2xl">{burst.heading}</h2>
          <ol className="m-0 grid list-none gap-2 p-0 md:grid-cols-3 md:gap-3">
            {burst.points.map((pt, i) => (
              <li key={pt} className="flex items-center gap-4 rounded-2xl bg-hazard px-4 py-3 text-[#111] md:flex-col md:items-start md:gap-2 md:p-5">
                <span aria-hidden="true" className="text-[2.5rem] font-extrabold leading-none md:text-6xl">{i + 1}</span>
                <span className="text-[1.0625rem] font-extrabold leading-snug md:text-xl">{pt}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      <nav aria-label="In this guide" className="mt-5">
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {rest.map((s) => (
            <li key={s.heading}>
              <Chip href={`#${anchorId(s.heading)}`}>{s.heading}</Chip>
            </li>
          ))}
        </ul>
      </nav>
      <div className="md:max-w-3xl">
        <HeroActions source={base.source} pill={false} whatsapp={false} className="mt-6" />
      </div>
    </HeroFrame>
  );
}
