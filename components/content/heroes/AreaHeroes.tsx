import { RatingBadge } from '@/components/home/RatingBadge';
import { TrustTiles } from '@/components/home/TrustTiles';
import type { AreaEntry } from '@/content/types';
import { areaPath, m25IndexMeta } from '@/lib/routes';
import { Chip, Eyebrow, HeroActions, HeroFrame, HeroTitle, PhotoCard, PinIcon, type HeroBase } from './parts';
import { PHOTOS } from './photos';

/** Phone: one column in source order. Desktop: text column left, the van card pinned top-right across the rows. */
const SPLIT = 'md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:gap-x-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]';
const LEFT = 'md:col-start-1';

/** The van as a small card with the "we come to you" line: the van photo, composed as a card rather than the home backdrop. */
function VanCard({ where }: { where: string }) {
  return (
    <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/15 bg-black/50 p-2.5 md:col-start-2 md:row-span-5 md:row-start-1 md:mt-0 md:flex-col md:items-stretch md:self-start md:p-3">
      <PhotoCard {...PHOTOS.van} sizes="(min-width: 1024px) 392px, (min-width: 768px) 328px, 112px" className="aspect-[4/3] w-28 shrink-0 md:w-full" loading="eager" />
      <p className="m-0 text-[0.9375rem] leading-snug text-white/90 md:px-1 md:pb-1 md:text-base">
        <strong className="block text-white">Mobile fitters across {where}</strong>
        Roadside, home or work: we come to you.
      </p>
    </div>
  );
}

/**
 * Area page: local-first. The place name leads, then the H1 and lede, then the roads we cover as chips (from the
 * area's own fact list) and the landmarks nearby, so a driver can check "is that me?" before anything else.
 */
export function AreaHero({ base, area }: { base: HeroBase; area: AreaEntry }) {
  return (
    <HeroFrame base={base} texture="map">
      <div className={SPLIT}>
        <div className={LEFT}>
          <HeroTitle
            base={base}
            size="md"
            eyebrow={
              <p className="m-0 mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[1.375rem] font-extrabold leading-none text-white md:text-[1.75rem]">
                <PinIcon className="size-6 shrink-0 text-brand md:size-7" />
                {area.name}
                {area.outsideLondon ? <span className="text-[0.875rem] font-bold text-white/70">{`· ${area.county ?? 'just outside London'}`}</span> : null}
              </p>
            }
          />
        </div>
        <div className={`${LEFT} mt-5`}>
          <p className="m-0 mb-2 text-[0.75rem] font-extrabold uppercase tracking-[0.12em] text-white/70">Roads we cover in {area.name}</p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {area.roads.slice(0, 6).map((r, i) => (
              <li key={r} className={i >= 4 ? 'max-md:hidden' : undefined}>
                <Chip>{r}</Chip>
              </li>
            ))}
          </ul>
          {area.landmarks.length ? (
            <p className="mb-0 mt-3 text-[0.9375rem] text-white/80">
              <span className="font-extrabold text-white">Near: </span>
              {area.landmarks.slice(0, 4).join(' · ')}
            </p>
          ) : null}
        </div>
        <VanCard where={area.name} />
        <div className={`${LEFT} mt-5`}>
          <RatingBadge />
        </div>
        <HeroActions source={base.source} className={`${LEFT} mt-3`} />
        <div className={LEFT}>
          <TrustTiles londonArrival={!area.outsideLondon} townArrival={area.outsideLondon} />
        </div>
      </div>
    </HeroFrame>
  );
}

/** Areas index: regions first. The London hubs and the M25 are big chips in the first screen. */
export function AreasIndexHero({ base, hubs }: { base: HeroBase; hubs: ReadonlyArray<AreaEntry> }) {
  return (
    <HeroFrame base={base} texture="map">
      <div className={SPLIT}>
        <div className={LEFT}>
          <HeroTitle base={base} size="md" eyebrow={<Eyebrow icon={<PinIcon className="size-5 text-brand" />}>Where we work</Eyebrow>} />
        </div>
        <nav aria-label="London areas" className={`${LEFT} mt-5`}>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {hubs.map((a) => (
              <li key={a.slug}>
                <Chip href={areaPath(a.slug)}>
                  <PinIcon className="size-4 shrink-0 text-brand" />
                  {a.name}
                </Chip>
              </li>
            ))}
            <li>
              <Chip href={m25IndexMeta.path} tone="hazard">M25 by junction</Chip>
            </li>
          </ul>
        </nav>
        <VanCard where="London" />
        <HeroActions source={base.source} className={`${LEFT} mt-5`} />
        <div className={LEFT}>
          <TrustTiles />
        </div>
      </div>
    </HeroFrame>
  );
}
