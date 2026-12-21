import { TEAM_NOTE } from '@/components/cta/copy';
import { OUTLINE_BUTTON } from '@/components/cta/styles';
import { CallNowButton } from '@/components/cta/CallNowButton';
import { PhoneLine } from '@/components/cta/PhoneLine';
import { WhatsAppButton } from '@/components/cta/WhatsAppButton';
import { PhoneIcon } from '@/components/cta/icons';
import { TrustTicks, TrustTiles } from '@/components/home/TrustTiles';
import { QuickHelpLauncher } from '@/components/quick-help/QuickHelpLauncher';
import { site } from '@/lib/config';
import { Chip, Eyebrow, HeroActions, HeroFrame, HeroTitle, PhotoCard, TickList, anchorId, type HeroBase } from './parts';
import { PHOTOS } from './photos';

/**
 * Prices: price-led. A white price card with the owner-confirmed "from" figure as the biggest thing on the band,
 * what every fitting includes, and a jump to how we price a job. The van photo is secondary, inside the card.
 */
export function PricesHero({ base, included, pricesAnchor }: { base: HeroBase; included: ReadonlyArray<string>; pricesAnchor: string }) {
  const from = site.trust.tyresFromGbp;
  return (
    <HeroFrame base={base} price={false}>
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] md:gap-12">
        <div>
          <HeroTitle base={base} size="md" eyebrow={<Eyebrow>Prices · agreed before we set off</Eyebrow>} />
        </div>
        <div className="mt-5 rounded-2xl bg-white p-4 text-ink md:row-span-2 md:mt-0 md:self-start md:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              {from ? (
                <>
                  <p className="m-0 text-[0.8125rem] font-extrabold uppercase tracking-[0.12em] text-muted">Tyres from</p>
                  <p className="m-0 text-[3.5rem] font-extrabold leading-none tracking-tight text-ink [font-variant-numeric:tabular-nums] md:text-7xl">£{from}</p>
                  {site.trust.noHiddenFees ? <p className="m-0 mt-1 text-[0.9375rem] font-bold text-muted">No hidden fees</p> : null}
                </>
              ) : (
                <p className="m-0 text-2xl font-extrabold">Price confirmed on the phone</p>
              )}
            </div>
            <PhotoCard {...PHOTOS.van} sizes="(min-width: 768px) 96px, 72px" className="aspect-[3/4] w-[4.5rem] shrink-0 md:w-24" />
          </div>
          <p className="m-0 mt-4 border-t border-line pt-3 text-[0.8125rem] font-extrabold uppercase tracking-[0.12em] text-muted">Every fitting includes</p>
          <TickList items={included} className="mt-2 grid-cols-2 text-ink" />
          <a href={`#${pricesAnchor}`} className="mt-3 inline-flex min-h-11 items-center font-extrabold text-ink underline underline-offset-4">
            How we price a job
          </a>
        </div>
        <div className="md:col-start-1">
          <HeroActions source={base.source} pill={false} />
          <TrustTiles />
        </div>
      </div>
    </HeroFrame>
  );
}

/** About: who we are. Company facts as a ledger, then the photo trio of our own call office, van and a night call-out. */
export function AboutHero({ base }: { base: HeroBase }) {
  const facts = [
    { k: 'Operated by', v: site.legalName },
    { k: 'Company no.', v: site.companyNo },
    { k: 'Registered in', v: site.registrationJurisdiction },
  ].filter((f): f is { k: string; v: string } => Boolean(f.v));
  // Phones: three equal small tiles (each well under the lede's area, so the text stays the LCP element).
  // Desktop: the office large on the left, the van and a night job stacked beside it.
  const trio = [
    { photo: PHOTOS.dispatchOffice, caption: 'Our dispatch office, where your call is answered', cls: 'md:row-span-2' },
    { photo: PHOTOS.van, caption: 'Our van brings the tyre and the kit to you', cls: '' },
    { photo: PHOTOS.nightJobWorkshop, caption: 'A night call-out, wheel off on the spot', cls: '' },
  ];

  return (
    <HeroFrame base={base}>
      <div className="md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] md:gap-12">
        <div>
          <HeroTitle base={base} size="md" eyebrow={<Eyebrow>Our own call team, workshop and fitters</Eyebrow>} />
          <dl className="m-0 mt-5 grid grid-cols-1 border-y border-white/15 sm:grid-cols-3">
            {facts.map((f) => (
              <div key={f.k} className="flex items-baseline justify-between gap-4 border-b border-white/10 py-2 last:border-b-0 sm:block sm:border-b-0 sm:py-3">
                <dt className="text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-white/70">{f.k}</dt>
                <dd className="m-0 text-right text-[0.9375rem] font-extrabold text-white sm:text-left">{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <ul className="m-0 mt-5 grid list-none grid-cols-3 gap-2 p-0 md:row-span-2 md:mt-0 md:grid-cols-[1.5fr_1fr] md:grid-rows-[13rem_13rem] md:gap-3 md:self-start">
          {trio.map(({ photo, caption, cls }) => (
            <li key={photo.src} className={cls}>
              <figure className="m-0 flex h-full flex-col">
                <PhotoCard {...photo} sizes="(min-width: 768px) 280px, 30vw" className="aspect-[4/3] w-full md:aspect-auto md:min-h-0 md:flex-1" />
                <figcaption className="mt-1.5 text-[0.75rem] leading-snug text-white/80 md:text-[0.8125rem]">{caption}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
        <div className="md:col-start-1">
          <HeroActions source={base.source} />
          <TrustTiles />
          <TrustTicks />
        </div>
      </div>
    </HeroFrame>
  );
}

/** Contact: the three ways to reach us are the hero itself, as big option cards. Dispatch office photo below them. */
export function ContactHero({ base }: { base: HeroBase }) {
  const card = 'flex flex-col rounded-2xl p-4 md:p-5';
  const label = 'm-0 text-[0.8125rem] font-extrabold uppercase tracking-[0.12em]';
  return (
    <HeroFrame base={base}>
      <div className="md:max-w-3xl">
        <HeroTitle base={base} size="md" eyebrow={<Eyebrow>Three ways to reach a dispatcher</Eyebrow>} />
      </div>
      <ul className="m-0 mt-6 grid list-none gap-3 p-0 md:grid-cols-3">
        <li className={`${card} border-2 border-brand bg-black/40`}>
          <p className={`${label} flex items-center gap-2 text-white/80`}>
            <PhoneIcon className="size-4" />
            1 · Call
          </p>
          <PhoneLine className="mt-1 text-left! [&_.phone-line-number]:text-[1.75rem] [&_.phone-line-number]:no-underline md:[&_.phone-line-number]:text-[2rem]" />
          <CallNowButton className="mt-3 md:mt-auto md:w-full" />
        </li>
        <li className={`${card} bg-white text-ink`}>
          <p className={`${label} text-muted`}>2 · Message</p>
          <p className="mb-3 mt-1 text-[0.9375rem]">{TEAM_NOTE}</p>
          <QuickHelpLauncher source={base.source} variant="outline" className={`${OUTLINE_BUTTON} md:mt-auto md:w-full`} />
        </li>
        {site.whatsappWaMe ? (
          <li className={`${card} border border-white/20 bg-[#0d2a19]`}>
            <p className={`${label} text-white/80`}>3 · Chat</p>
            <p className="mb-3 mt-1 text-[0.9375rem] text-white/90">Send your location, car and what happened. A pre-filled message opens in WhatsApp.</p>
            <WhatsAppButton className="md:mt-auto md:w-full" />
          </li>
        ) : null}
      </ul>
      <div className="mt-5 flex items-center gap-3 md:max-w-xl">
        <PhotoCard {...PHOTOS.dispatchOffice} sizes="(min-width: 768px) 160px, 112px" className="aspect-[4/3] w-28 shrink-0 md:w-40" />
        <p className="m-0 text-[0.9375rem] leading-snug text-white/90">
          <strong className="block text-white">Our dispatch office, where your call is answered</strong>
          We answer our own phones and we fit the tyres ourselves.
        </p>
      </div>
    </HeroFrame>
  );
}

/** FAQ: compact. No photo; the hero is the question index, chips jump straight to each group of answers. */
export function FaqHero({ base, groups }: { base: HeroBase; groups: ReadonlyArray<{ heading: string; count: number }> }) {
  return (
    <HeroFrame base={base}>
      <div className="md:max-w-3xl">
        <HeroTitle base={base} size="md" eyebrow={<Eyebrow>Questions</Eyebrow>} />
        <nav aria-label="Jump to a topic" className="mt-5">
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
            {groups.map((g) => (
              <li key={g.heading}>
                <Chip href={`#${anchorId(g.heading)}`}>
                  {g.heading}
                  <span className="rounded-full bg-white/15 px-1.5 text-[0.75rem] text-white/85">{g.count}</span>
                </Chip>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-6 border-t border-white/15 pt-5">
          <p className="m-0 mb-3 text-[1.0625rem] font-extrabold text-white">Need help now rather than an answer?</p>
          <HeroActions source={base.source} pill={false} whatsapp={false} note={false} className="" />
        </div>
      </div>
    </HeroFrame>
  );
}

/** Privacy notice: a plain summary and contact for data requests, not the call-to-action hero of the service pages. */
export function PrivacyHero({ base, summary, sections, email }: { base: HeroBase; summary: ReadonlyArray<string>; sections: ReadonlyArray<string>; email: string }) {
  return (
    <HeroFrame base={base}>
      <div className="md:max-w-3xl">
        <HeroTitle base={base} size="md" eyebrow={<Eyebrow>Your data, in plain English</Eyebrow>} />
        <TickList items={summary} className="mt-5 text-white" />
        <nav aria-label="Jump to a section" className="mt-5">
          <ul className="m-0 flex list-none flex-nowrap gap-2 overflow-x-auto p-0 md:flex-wrap md:overflow-visible">
            {sections.map((s) => (
              <li key={s} className="shrink-0">
                <Chip href={`#${anchorId(s)}`}>{s}</Chip>
              </li>
            ))}
          </ul>
        </nav>
        <p className="m-0 mt-5 border-t border-white/15 pt-4 text-[1.0625rem] text-white">
          Questions or a data request: <a href={`mailto:${email}`} className="font-extrabold text-white underline underline-offset-4">{email}</a>
        </p>
      </div>
    </HeroFrame>
  );
}
