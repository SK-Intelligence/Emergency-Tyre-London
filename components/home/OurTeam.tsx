import Image from 'next/image';

const PHOTOS = [
  { src: '/images/dispatch-office.webp', w: 900, h: 675, alt: 'Desk and chairs in the 247 Emergency Tyres London dispatch office', caption: 'Our dispatch office, where your call is answered' },
  { src: '/images/mobile-tyre-fitting-van.webp', w: 1200, h: 900, alt: '247 Emergency Tyres London mobile tyre fitting van', caption: 'Our van brings the tyre and the kit to you' },
  { src: '/images/night-job-wheel-off.webp', w: 940, h: 1070, alt: 'White car raised on a trolley jack with a rear wheel off, lit by a floodlight', caption: 'A night call-out, wheel off on the spot' },
  { src: '/images/tyre-blowout-roadside.webp', w: 800, h: 1422, alt: 'Blown front tyre on a car stopped at the roadside', caption: 'The kind of blowout we are called out to' },
] as const;

export function OurTeam() {
  return (
    <section aria-labelledby="team-h2" className="mx-auto max-w-6xl px-4 pt-10">
      <h2 id="team-h2" className="m-0 text-[1.5rem] md:text-3xl">Our own call team and fitters</h2>
      <p className="mb-4 mt-2 max-w-[65ch] text-[1.0625rem] text-muted">
        We answer our own phones and we fit the tyres ourselves. Your call comes into our office, and one of our fitters brings the tyre and the
        equipment to you.
      </p>
      <ul className="m-0 grid list-none grid-cols-2 gap-2 p-0 md:grid-cols-4 md:gap-4">
        {PHOTOS.map((p) => (
          <li key={p.src} className="m-0">
            <figure className="m-0">
              {/* Phone slot is ~175-220 css px; 160px caps the pick at 480w even at 3x DPR (plan T item 2). */}
              <Image
                src={p.src}
                width={p.w}
                height={p.h}
                alt={p.alt}
                sizes="(min-width: 768px) 270px, (min-width: 640px) 30vw, 240px"
                className="aspect-[3/4] h-auto w-full rounded-xl object-cover"
              />
              <figcaption className="mt-1.5 text-[0.8125rem] leading-snug text-muted">{p.caption}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
