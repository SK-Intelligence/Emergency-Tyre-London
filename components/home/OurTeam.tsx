import Image from 'next/image';

const PHOTOS = [
  { src: '/images/dispatch-office.webp', w: 900, h: 675, alt: 'Desk and chairs in the 247 Emergency Tyres London dispatch office', caption: 'Our dispatch office, where your call is answered' },
  { src: '/images/tyre-changer-workshop.webp', w: 800, h: 1422, alt: 'Tyre changing machine with a steel wheel in the workshop', caption: 'Our tyre changer' },
  { src: '/images/wheel-balancer-workshop.webp', w: 800, h: 1422, alt: 'Red wheel balancing machine in the workshop', caption: 'Wheels are balanced before fitting' },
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
        <li className="col-span-2 m-0 md:hidden">
          <figure className="m-0">
            <Image
              src="/images/mobile-tyre-fitting-van.webp"
              width={1200}
              height={900}
              alt="247 Emergency Tyres London mobile tyre fitting van"
              sizes="100vw"
              className="aspect-[4/3] h-auto w-full rounded-xl object-cover"
            />
            <figcaption className="mt-1.5 text-[0.8125rem] leading-snug text-muted">One of our vans</figcaption>
          </figure>
        </li>
        {PHOTOS.map((p) => (
          <li key={p.src} className="m-0">
            <figure className="m-0">
              <Image
                src={p.src}
                width={p.w}
                height={p.h}
                alt={p.alt}
                sizes="(min-width: 768px) 270px, 50vw"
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
