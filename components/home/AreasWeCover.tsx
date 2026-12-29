import { beyondLondonAreas, homeSections } from '@/content/pages';
import { FAR_TOWN_CHIPS, OTHER_AREA_CHIPS, HUB_CHIPS, M25_CHIPS } from './homeData';

const chipClass = 'flex min-h-12 items-center rounded-full bg-surface px-4 text-[0.9375rem] font-extrabold text-ink no-underline active:bg-line';
const labelClass = 'm-0 mb-2 mt-5 text-[0.8125rem] font-extrabold uppercase tracking-wider text-muted';

type Chip = { label: string; href: string };

/** A closed list of links: in the HTML from the start, visible once opened. */
function MoreChips({ chips, noun }: { chips: ReadonlyArray<Chip>; noun: string }) {
  return (
    <details className="group mt-3">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 md:w-fit rounded-full border-2 border-muted bg-surface px-4 text-[0.9375rem] font-extrabold text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-brand-strong [&::-webkit-details-marker]:hidden">
        <span>Show all {chips.length} {noun}</span>
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 7.5l5 5 5-5" /></svg>
      </summary>
      <ul className="m-0 mt-3 flex list-none flex-wrap gap-2 p-0">
        {chips.map((a) => (
          <li key={a.href}><a href={a.href} className={chipClass}>{a.label}</a></li>
        ))}
      </ul>
    </details>
  );
}

export function AreasWeCover() {
  return (
    <section aria-labelledby="areas-h2" className="mx-auto max-w-6xl px-4 pt-8">
      <h2 id="areas-h2" className="m-0 mb-3 text-[1.5rem] md:text-3xl">{homeSections.coverage.heading}</h2>
      <p className="mt-0 max-w-[65ch] text-[1.0625rem] leading-relaxed">{homeSections.coverage.body}</p>

      <h3 className={labelClass}>London areas</h3>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {HUB_CHIPS.map((a) => (
          <li key={a.href}><a href={a.href} className={chipClass}>{a.label}</a></li>
        ))}
      </ul>

      <MoreChips chips={OTHER_AREA_CHIPS} noun="more areas" />

      <h3 className={labelClass}>Towns up to the Midlands</h3>
      <MoreChips chips={FAR_TOWN_CHIPS} noun="towns" />

      <h3 className={labelClass}>M25 junction ranges</h3>
      <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 md:flex md:flex-wrap">
        {M25_CHIPS.map((a) => (
          <li key={a.href}><a href={a.href} className={`${chipClass} justify-center md:justify-start`}>{a.label}</a></li>
        ))}
      </ul>

      <p className="mb-0 mt-4 max-w-[65ch] pb-4 text-[1.0625rem] leading-relaxed">
        {beyondLondonAreas.length > 0 ? `We also cover ${beyondLondonAreas.map((a) => a.name).join(', ')}. ` : null}
        <a href="/mobile-tyre-fitting" className="font-extrabold text-brand-strong underline">See the full list on the areas page</a>.
      </p>
    </section>
  );
}
