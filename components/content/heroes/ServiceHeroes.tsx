import Image from 'next/image';
import { RatingBadge } from '@/components/home/RatingBadge';
import { TrustTicks } from '@/components/home/TrustTiles';
import type { ServiceEntry } from '@/content/types';
import { servicePath } from '@/lib/routes';
import { Eyebrow, HeroActions, HeroFrame, HeroTitle, PhotoCard, anchorId, type HeroBase } from './parts';
import { servicePhoto } from './photos';

function Chevron() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className="size-4 shrink-0 text-brand">
      <path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Service page: photo-led. The photo is the job itself (a puncture, a blowout, a night call-out). On phones it
 * is a thumbnail in a "job card" beside jump links to the page's own sections; on desktop it fills the right column.
 */
export function ServiceHero({ base, service }: { base: HeroBase; service: ServiceEntry }) {
  const photo = servicePhoto(service.slug);
  const jumps = service.sections.slice(0, 4).map((s) => s.heading);
  const offering = service.offeringOnly;
  return (
    <HeroFrame base={base} price={offering?.fromPrice ?? true}>
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_340px] md:gap-12 lg:grid-cols-[minmax(0,1fr)_400px]">
        <div>
          <HeroTitle base={base} eyebrow={<Eyebrow>{offering?.eyebrow ?? 'Mobile service · at your car'}</Eyebrow>} />
          <div className="mt-5 flex gap-3 rounded-2xl border border-white/15 bg-white/[0.05] p-3 md:p-4">
            <PhotoCard {...photo} sizes="96px" className="aspect-[3/4] w-[5.5rem] shrink-0 md:hidden" />
            <nav aria-label="On this page" className="min-w-0 flex-1">
              <p className="m-0 text-[0.75rem] font-extrabold uppercase tracking-[0.12em] text-white/70">On this page</p>
              <ul className="m-0 list-none p-0 md:grid md:grid-cols-2 md:gap-x-6">
                {jumps.map((h) => (
                  <li key={h}>
                    <a href={`#${anchorId(h)}`} className="flex min-h-11 items-center gap-1.5 text-[0.9375rem] font-bold leading-tight text-white no-underline hover:underline">
                      <Chevron />
                      {h}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
          <RatingBadge className="mt-5" />
          <HeroActions source={base.source} className="mt-3" pill={offering?.fromPrice ?? true} />
          <TrustTicks roadside={!offering} />
        </div>
        <PhotoCard {...photo} sizes="(min-width: 1024px) 400px, 340px" className="hidden aspect-[3/4] md:block" preloadMedia="(min-width: 768px)" />
      </div>
    </HeroFrame>
  );
}

/** Services index: grid-led. Every service is a photo tile in the first screen, so the page reads as a menu, not an article. */
export function ServicesIndexHero({ base, services }: { base: HeroBase; services: ReadonlyArray<ServiceEntry> }) {
  return (
    <HeroFrame base={base}>
      <div className="md:max-w-3xl">
        <HeroTitle base={base} size="md" eyebrow={<Eyebrow>{services.length} services · one phone call</Eyebrow>} />
      </div>
      <nav aria-labelledby="services-grid-h2" className="mt-6">
        <h2 id="services-grid-h2" className="sr-only">What we do</h2>
        <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 md:grid-cols-3 md:gap-3">
          {services.map((s) => {
            const p = servicePhoto(s.slug);
            return (
              <li key={s.slug}>
                <a
                  href={servicePath(s.slug)}
                  className="group flex h-full items-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.06] p-2 text-[0.9375rem] font-extrabold leading-tight text-white no-underline hover:border-white/40 md:gap-4 md:p-3 md:text-lg"
                >
                  <Image src={p.src} width={p.width} height={p.height} alt="" sizes="(min-width: 768px) 72px, 44px" className="aspect-[3/4] w-11 shrink-0 rounded-lg object-cover md:w-[4.5rem]" />
                  <span className="min-w-0 underline decoration-white/30 underline-offset-4 group-hover:decoration-white">{s.h1}</span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="md:max-w-3xl">
        <HeroActions source={base.source} className="mt-6" />
      </div>
    </HeroFrame>
  );
}
