import Image from 'next/image';

const SHOTS = [
  { file: 'shredded-tyre-blowout-alloy', alt: 'Tyre shredded off an alloy wheel after a blowout', caption: 'Blowout, tyre off the rim' },
  { file: 'van-tyre-blowout-roadside', alt: 'Van tyre torn open at the roadside', caption: 'Van tyre blowout' },
  { file: 'flat-tyre-roadside-callout', alt: 'Flat tyre broken up after being driven on', caption: 'Driven on flat' },
  { file: 'tyre-sidewall-damage-night', alt: 'Damaged sidewall on an alloy wheel at night', caption: 'Sidewall damage at night' },
  { file: 'kerbed-alloy-flat-tyre', alt: 'Flat low-profile tyre on a gold alloy wheel', caption: 'Flat on a low-profile tyre' },
  { file: 'puncture-flat-tyre-alloy', alt: 'Flat tyre on a car alloy wheel', caption: 'Puncture, fully flat' },
  { file: 'damaged-tyre-sidewall', alt: 'Bulge and damage on a tyre sidewall', caption: 'Unsafe sidewall' },
  { file: 'tyre-puncture-tread', alt: 'Puncture in a tyre tread', caption: 'Nail in the tread' },
] as const;

/** Phone: swipeable row (snap). Desktop: 4-column grid. Images lazy-load below the hero. */
export function BlowoutGallery() {
  return (
    <section aria-labelledby="blowouts-h2" className="mx-auto max-w-6xl pt-10">
      <div className="px-4">
        <h2 id="blowouts-h2" className="m-0 text-[1.5rem] md:text-3xl">Blowouts and flats we sort out</h2>
        <p className="mb-4 mt-2 max-w-[65ch] text-[1.0625rem] text-muted">
          From a tyre torn off the rim to a nail in the tread. If it looks like one of these, stay safe and call us.
        </p>
      </div>
      {/* The sideways scroller is a focusable named region so keyboard users can reach and arrow through it (axe scrollable-region-focusable).
          Ring = the site's global :focus-visible (3px ink); only the offset is overridden, inward, because the scroller is full-bleed on phones. */}
      <div
        role="region"
        aria-label="Tyre blowout photos, scroll sideways"
        tabIndex={0}
        className="snap-x snap-mandatory scroll-px-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] focus-visible:outline-offset-[-5px]! md:overflow-visible"
      >
        <ul className="m-0 flex list-none gap-3 p-0 md:grid md:grid-cols-4 md:gap-4">
          {SHOTS.map((s) => (
            <li key={s.file} className="m-0 w-[62%] shrink-0 snap-start md:w-auto">
              <figure className="m-0">
                {/* Phone slot is ~175-220 css px; 160px caps the pick at 480w even at 3x DPR (plan T item 2). */}
                <Image
                  src={`/images/blowouts/${s.file}.webp`}
                  width={480}
                  height={640}
                  alt={s.alt}
                  sizes="(min-width: 768px) 270px, (min-width: 640px) 30vw, 240px"
                  className="aspect-[3/4] h-auto w-full rounded-xl object-cover"
                />
                <figcaption className="mt-1.5 text-[0.875rem] font-semibold leading-snug text-ink">{s.caption}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
