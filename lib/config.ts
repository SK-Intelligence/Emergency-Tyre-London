// Single source of truth for business facts, queue tuning and indexability.
// Going live = edit GO_LIVE_REQUIRED fields below + env vars (see GO-LIVE.md).

/** Ofcom drama-range placeholder. The only place this number may appear outside tests (scripts/check-forbidden-text.mjs). */
export const PLACEHOLDER_PHONE = { display: '020 7946 0123', e164: '+442079460123' } as const;

/**
 * A place in the business's service area. schema.org type (lib/jsonld.ts areaServedNode): borough, district and a
 * region with a Wikidata id -> AdministrativeArea; corridors and informal regions (North London...) -> Place.
 */
export type ServiceArea = {
  name: string;
  kind: 'borough' | 'district' | 'corridor' | 'region';
  /** Towns named in the plain-text coverage lists. */
  towns: readonly string[];
  /** Only where /mobile-tyre-fitting/<slug> exists. */
  slug?: string;
  /** One of the 20 service areas on the Google Business Profile. */
  gbp?: boolean;
  /** Wikidata item, only when matched by its ONS GSS code (Wikidata P836); otherwise omitted, never guessed. */
  wikidata?: `Q${number}`;
};

export const motorwayServiceAreas = {
  m25: { name: 'M25', kind: 'corridor', towns: [] },
  m4: { name: 'M4 around Heathrow, Hounslow and Slough', kind: 'corridor', towns: [] },
} as const satisfies Record<string, ServiceArea>;

/** A UK postal address, stored once and formatted by lib/address.ts. */
export type PostalAddress = {
  streetAddress: string;
  sublocality: string | null;
  addressLocality: string;
  /** Constituent country as Companies House prints it in the registered office ("England"). */
  country: string | null;
  postalCode: string;
  addressCountry: 'GB';
};

export const site = {
  siteLive: true,
  name: '247 Emergency Tyres London', // Owner-confirmed public trading name, 2026-11-16; REQUIRED for go-live
  // Public address: canonicals, sitemap and JSON-LD. The vercel.app alias still serves the site.
  domain: 'https://emergencytyrelondon.co.uk', // REQUIRED for go-live
  // Stable production alias. Fixed into the approved WhatsApp template button URLs,
  // so it must NOT follow the custom domain (plan D3).
  templateBaseUrl: 'https://emergency-tyre-london.vercel.app',
  phone: { display: '07882 375227', e164: '+447882375227' } as { display: string; e164: string }, // REQUIRED. Owner's mobile for now (2026-11-16); may be swapped
  // OPTIONAL: null => the UI hides the element entirely (no "[placeholder]" text on any page)
  // Owner, 2026-11-17: 07882 375227 is on WhatsApp.
  whatsappDisplay: '07882 375227' as string | null,
  whatsappWaMe: '447882375227' as string | null, // digits only, for https://wa.me/
  companyNo: '17575427' as string | null, // schema.org identifier ("Company number") when set
  legalName: '247 EMERGENCY TYRES LONDON LTD' as string | null, // registered company name; schema.org legalName when set
  // Google Business Profile (verified, cid 5951470832207905718). The public profile shows no street address:
  // curl grep for TW3 2JF / Wills Crescent / hanworth = 0 on the profile and on the review chain's final page, 2026-12-08.
  // reviewUrl is the exact /review redirect target (next.config.ts), pinned by tests/review-redirect.test.ts.
  gbp: {
    profileUrl: 'https://www.google.com/maps?cid=5951470832207905718',
    reviewUrl: 'https://g.page/r/CbbD2Yww35dSEBM/review',
  } as { profileUrl: string; reviewUrl: string } | null,
  // Places API place id for the live reviews (lib/google-reviews.ts). null => no fetch, the snapshot below is shown.
  // Derived from the Maps FID 0x2b6f72c5cf971df:0x5297df308cd9c3b6 and opened in Maps: our listing, 5.0 from 24 reviews (2026-12-15).
  google: { placeId: 'ChIJ33H5XCz3tgIRtsPZjDDfl1I' as string | null },
  // Official profiles (GBP, Facebook, Yell...). schema.org sameAs when non-empty.
  // Only records checked to match this business and to carry no address (Trustpilot: claimed, no street address, 2026-12-09; FreeIndex: TW3 2JF / Wills Crescent grep = 0,
  // 2026-11-24; GBP: TW3 2JF / Wills Crescent / hanworth grep = 0, 2026-12-08).
  sameAs: [
    'https://find-and-update.company-information.service.gov.uk/company/17575427',
    'https://emergencytyreslondon.freeindex.co.uk',
    'https://www.google.com/maps?cid=5951470832207905718',
    'https://uk.trustpilot.com/review/emergencytyrelondon.co.uk',
  ] as readonly string[],
  // Search console verification tokens, rendered as <meta> only when set (DNS verification is preferred).
  verification: null as { google?: string; bing?: string } | null,
  // The registered office lives in lib/registered-office.ts (server-only): this file ships to the browser.
  registrationJurisdiction: 'England and Wales' as string | null,
  about: {
    intro: 'Mobile tyre fitting in London, the M25 and surrounding towns, with help arranged by phone or by messaging the team.',
    body: 'We send mobile fitters to your vehicle. Tell us where the car is, what happened to the tyre and whether you are safely stopped. We discuss the work and quote before dispatch.\n\nWe cover London and nearby motorway routes, including the M25 and M4. We can fit at a vehicle on a suitable hard shoulder when it is safe and lawful. Our motorway guides help you describe your location and explain when to call for emergency help first.',
  } as { intro: string; body: string } | null,
  dispatcher: { name: null as string | null }, // null => "A dispatcher will ring 07•••412"
  // Copied from the Google Maps listing 2026-12-15 (cid 5951470832207905718): 5.0 stars, 24 reviews (23 five-star, 1 four-star).
  // Visual only, never in JSON-LD (scripts/check-jsonld.ts forbids it). Hidden when null.
  rating: { value: 5.0, count: 24 } as { value: number; count: number } | null,
  // Hero stat tiles. Each renders only when set to a real, owner-supplied figure (never estimates).
  // Owner-confirmed 2026-11-17, in-session: 7,000+ tyres fitted, 8 years fitting tyres.
  stats: { tyresFitted: 7000 as number | null, yearsTrading: 8 as number | null },
  // Owner-confirmed 2026-11-17, in-session: insured, workmanship guarantee, no hidden fees, tyres from £80,
  // card / Apple Pay / Google Pay accepted. Set a field to false/null to hide it.
  trust: {
    fullyInsured: true as boolean,
    workmanshipGuarantee: true as boolean,
    noHiddenFees: true as boolean,
    tyresFromGbp: 80 as number | null,
    payments: ['Visa', 'Mastercard', 'Apple Pay', 'Google Pay'] as readonly string[],
  },
  // Verbatim from the Google Maps listing, copied 2026-12-15 (spelling and wording left as the customers wrote it).
  // `where` is the place the customer names (null => no place shown); `stars` is that review's own rating.
  reviews: [
    { author: 'Hasan K.', where: null, stars: 5, text: 'Really amazing service, I am very satisfied. They were quick, friendly and did a brilliant job. Highly recommended!' },
    { author: 'AVAX', where: 'M25', stars: 5, text: 'Called out 247 emergency tyres, they came within 15 minutes as broken down on M25, it was a busy motorway and we we worried, got everything up quickly, friendly and good service' },
    { author: 'farhat g.', where: 'M4', stars: 5, text: 'needed tyre change on the M4 after a puncture the guys were realy helpful very quick service and got me back on the road in no time\u2026 Really appriciate the help highly recomended' },
    { author: 'Umeed A.', where: null, stars: 5, text: 'Excellent service from start to finish. Very professional, reliable and quick response. Great customer service and reasonable prices. Highly recommended for anyone needing emergency tyre assistance!' },
    { author: 'Musa G.', where: 'M25, Enfield', stars: 4, text: 'had a tyre blow out in m25 near Enfield at midnight, they came quick in 20 minuets. Very quick service would definitly recomend' },
    { author: 'Usman K.', where: null, stars: 5, text: 'Fantastic service, cannot fault them at all! Very reliable and trustworthy, exactly what you\u2019d want in an emergency.' },
    { author: 'Abhinav R.', where: null, stars: 5, text: 'Excellent service and extremely reliable!! Really appreciate the help and would highly recommend to anyone in need of an emergency tyre replacement!' },
    { author: 'omar', where: null, stars: 5, text: 'Came within 15 minutes and was quoted a reasonable price.' },
  ] as ReadonlyArray<{ author: string; where: string | null; stars: 1 | 2 | 3 | 4 | 5; text: string }>,
  queue: {
    baseSec: 120,
    perAheadSec: 180,
    maxCountdownSec: 900,
    escalateAfterSec: 120,
    requestTtlMin: 60,
    staleAfterMin: 20,
    pollIntervalSec: 10,
    pollAfterDeadlineSec: 30,
    pollMaxSec: 1200,
    staleDataSec: 60,
    staleFailedPolls: 3,
    redisTimeoutMs: 1500,
    serverBudgetMs: 7000,
    clientAttemptTimeoutMs: 10000,
    // Global paging circuit breaker: WhatsApp pages per 10 min across all customers. Over it,
    // requests still go out by email (email_only) and log paging_circuit_open.
    pagingCircuitPer10Min: 60,
  },
  // Dispatch time in minutes. Read only through lib/claims.ts (dispatchMinutes claim).
  fitterEtaMin: 10,
  // Owner-claim gating (lib/claims.ts). false => the hedged wording, with no numbers, ships; true => the
  // firm wording. Each flag maps to a content/factcheck.ts ownerToConfirm row. Set one true only when the
  // owner confirms it, and record who, when and how on that row.
  claims: {
    // Owner, 2026-11-16, in-session: a fitter is on the way within 10 minutes of a call, 24/7.
    dispatchMinutesConfirmed: true as boolean,
    // Owner confirmed bank holidays, 24/7 live answers and M25 arrival ranges on 2026-12-13, and in-place motorway fitting on 2026-12-20.
    // Owner, 2026-12-16, in-session: bank holidays re-confirmed (all day, every day, including bank holidays).
    bankHolidaysConfirmed: true as boolean,
    personAnswers247Confirmed: true as boolean,
    etaRangesConfirmed: true as boolean,
    londonArrivalConfirmed: true as boolean, // Owner, 2026-12-29, in chat: all London, maximum 10–15 minute wait, met nearly every time (was 15–20 from 2026-11-16).
    townArrivalConfirmed: true as boolean, // Owner, 2026-12-29, in chat: towns outside London, up to the Midlands, typically 15–20 minutes; drivers are stationed there.
    motorwayPolicyConfirmed: true as boolean,
    // Owner, 2026-12-09, in chat: always-on team, fast reply to messages.
    teamMessage247Confirmed: true as boolean,
  },
  /**
   * The 20 areas on the Google Business Profile, in ROI order (roi/v2/ranking_v2.md), then the other places
   * schema.org areaServed names (no `gbp`, so they stay out of the GBP coverage lists). Plain-text coverage list only:
   * `slug` is set only where an /mobile-tyre-fitting/<slug> page exists; do not add a slug for a page that does not.
   * kind 'borough' = Greater London borough; 'district' = outside Greater London. Districts never carry an arrival-time claim; a borough with its own page uses the London area wording.
   * Wikidata ids: matched by ONS GSS code (Wikidata P836, code in the trailing comment) via query.wikidata.org and
   * the wbsearchentities API, 2026-11-23. South Bucks is a former district (merged into Buckinghamshire, 2020): no id.
   */
  serviceAreas: [
    { name: 'Sevenoaks', kind: 'district', towns: ['Swanley', 'Otford'], slug: 'sevenoaks', gbp: true, wikidata: 'Q1499339' }, // E07000111
    { name: 'Epping Forest', kind: 'district', towns: ['Epping', 'Loughton', 'Waltham Abbey'], slug: 'epping-forest', gbp: true, wikidata: 'Q1347659' }, // E07000072
    { name: 'Havering', kind: 'borough', towns: ['Romford', 'Upminster'], slug: 'havering', gbp: true, wikidata: 'Q215038' }, // E09000016
    { name: 'Hillingdon', kind: 'borough', towns: [], slug: 'hillingdon', gbp: true, wikidata: 'Q205690' }, // E09000017
    { name: 'Reigate and Banstead', kind: 'district', towns: ['Reigate', 'Redhill'], slug: 'reigate-and-banstead', gbp: true, wikidata: 'Q2066396' }, // E07000211
    { name: 'Tandridge', kind: 'district', towns: ['Oxted', 'Caterham'], slug: 'tandridge', gbp: true, wikidata: 'Q2301760' }, // E07000215
    { name: 'Windsor and Maidenhead', kind: 'district', towns: ['Windsor', 'Maidenhead'], slug: 'windsor-and-maidenhead', gbp: true, wikidata: 'Q1368496' }, // E06000040
    { name: 'South Bucks', kind: 'district', towns: ['Beaconsfield', 'Gerrards Cross', 'Iver'], slug: 'beaconsfield-gerrards-cross', gbp: true },
    { name: 'Gravesham', kind: 'district', towns: ['Gravesend'], slug: 'gravesham', gbp: true, wikidata: 'Q1459781' }, // E07000109
    { name: 'Hounslow', kind: 'borough', towns: [], slug: 'hounslow', gbp: true, wikidata: 'Q214162' }, // E09000018
    { name: 'Dartford', kind: 'district', towns: [], slug: 'dartford', gbp: true, wikidata: 'Q894082' }, // E07000107
    { name: 'Barnet', kind: 'borough', towns: [], slug: 'barnet', gbp: true, wikidata: 'Q151048' }, // E09000003
    { name: 'Runnymede', kind: 'district', towns: ['Egham', 'Chertsey', 'Addlestone'], slug: 'runnymede', gbp: true, wikidata: 'Q9324032' }, // E07000212
    { name: 'Enfield', kind: 'borough', towns: [], slug: 'enfield', gbp: true, wikidata: 'Q210531' }, // E09000010
    { name: 'Bromley', kind: 'borough', towns: [], slug: 'bromley', gbp: true, wikidata: 'Q208201' }, // E09000006
    { name: 'Guildford', kind: 'district', towns: [], slug: 'guildford', gbp: true, wikidata: 'Q894086' }, // E07000209
    { name: 'Welwyn Hatfield', kind: 'district', towns: ['Hatfield', 'Welwyn Garden City'], slug: 'welwyn-hatfield', gbp: true, wikidata: 'Q2166127' }, // E07000241
    { name: 'Thurrock', kind: 'district', towns: ['Grays', 'Lakeside'], slug: 'thurrock', gbp: true, wikidata: 'Q1549155' }, // E06000034
    { name: 'Dacorum', kind: 'district', towns: ['Hemel Hempstead'], slug: 'dacorum', gbp: true, wikidata: 'Q931180' }, // E07000096
    { name: 'Hertsmere', kind: 'district', towns: ['Borehamwood', 'Potters Bar'], slug: 'hertsmere', gbp: true, wikidata: 'Q1614775' }, // E07000098
    // Not on the GBP list: areaServed only, kept while their pages exist.
    { name: 'Greater London', kind: 'region', towns: [], wikidata: 'Q23306' }, // E12000007
    { name: 'Central London', kind: 'region', towns: [], slug: 'central-london' },
    { name: 'North London', kind: 'region', towns: [], slug: 'north-london' },
    { name: 'South London', kind: 'region', towns: [], slug: 'south-london' },
    { name: 'East London', kind: 'region', towns: [], slug: 'east-london' },
    { name: 'West London', kind: 'region', towns: [], slug: 'west-london' },
    ...Object.values(motorwayServiceAreas),
    { name: 'A406 North Circular', kind: 'corridor', towns: [], slug: 'a406-north-circular' },
    { name: 'Slough', kind: 'district', towns: [], slug: 'slough', wikidata: 'Q21163036' }, // E06000039
    { name: 'Spelthorne', kind: 'district', towns: [], slug: 'spelthorne', wikidata: 'Q1234166' }, // E07000213
  ] as ReadonlyArray<ServiceArea>,
  // Enabled 2026-12-15; sheet-mounted hold.
  // No enabled + reviewed + valid destination => no Google tag or consent interface.
  // askConsent: true shows the Accept/Reject cookie notice and keeps Google's cookies off until Accept.
  // false (owner decision, 2026-12-26, for now): no notice, measurement is on from the first page. A saved Reject and
  // the footer's Cookie preferences always win. The notice text and /privacy follow this setting.
  analytics: { enabled: true, accountReviewed: true, ga4Id: 'G-X63WKKNPKR', adsId: '', askConsent: false as boolean },
} as const;

/**
 * Explicit owner override: the site is live while placeholder details remain. Set to null to restore
 * the strict go-live gate (scripts/check-go-live.ts then fails on every outstanding item again).
 */
export const goLiveOverride: { approvedBy: string; date: string; reason: string } | null = {
  approvedBy: 'owner',
  date: '2026-11-12',
  reason: 'Launch with placeholder phone/company details; owner will correct after',
};

type GoLiveOverride = NonNullable<typeof goLiveOverride>;

/** Pure verdict of scripts/check-go-live.ts: with an override every problem is a warning and the gate passes. */
export function goLiveVerdict(problems: readonly string[], override: GoLiveOverride | null): { exitCode: 0 | 1; warnings: string[] } {
  if (!problems.length) return { exitCode: 0, warnings: [] };
  if (!override) return { exitCode: 1, warnings: [] };
  return {
    exitCode: 0,
    warnings: [`OVERRIDE active (approved by ${override.approvedBy} on ${override.date}: ${override.reason})`, ...problems],
  };
}

export const GO_LIVE_REQUIRED = ['name', 'phone', 'domain'] as const;

/** Pure form of the D7 rule, exported so the truth table can be unit-tested. */
export function indexableFor(
  siteLive: boolean,
  env: { VERCEL_ENV?: string; NEXT_PUBLIC_SITE_LIVE?: string },
): boolean {
  const v = env.VERCEL_ENV;
  if (!v) return siteLive || env.NEXT_PUBLIC_SITE_LIVE === '1'; // local only
  return v === 'production' && siteLive;
}

/**
 * The ONLY input to robots.ts, robots metadata, X-Robots-Tag and the go-live gates.
 * The env override is honoured only when VERCEL_ENV is unset (local builds).
 */
export const isIndexable = (): boolean =>
  indexableFor(site.siteLive, {
    VERCEL_ENV: process.env.VERCEL_ENV,
    NEXT_PUBLIC_SITE_LIVE: process.env.NEXT_PUBLIC_SITE_LIVE,
  });

/** Deployment env for runtime (non-robots) rules: origin allowlist, test seams, dev-mode refusal. undefined off-Vercel. */
export const vercelEnv = (): string | undefined => process.env.VERCEL_ENV || undefined;

/** "Tyres from £80. " for meta descriptions (trailing space); empty while tyresFromGbp is null. */
export const fromGbpNote = (): string => (site.trust.tyresFromGbp ? `Tyres from £${site.trust.tyresFromGbp}. ` : '');

/** Pure core of affordableMeta, with the from-price passed in (so tests can exercise the null branch). */
export function withAffordable<T extends { title: string; metaDescription: string }>(entry: T, from: number | null, opts: { title?: boolean } = {}): T {
  if (!from) return entry;
  // '&' counts as '&amp;' (5 chars) in the served <title>.
  const fits = entry.title.replace(/&/g, '&amp;').length + 11 < 60; // e2e seo.spec requires < 60
  const title = opts.title !== false && !/affordable/i.test(entry.title) && fits ? `Affordable ${entry.title}` : entry.title;
  const upgraded = entry.metaDescription.replace(`Tyres from £${from}.`, `Affordable tyres from £${from}.`);
  const metaDescription = upgraded.length <= 155 ? upgraded : entry.metaDescription;
  return { ...entry, title, metaDescription };
}

/**
 * Owner (2026-12-21): pair the from-price with "affordable" wherever it fits Google's snippet limits
 * (title ≤ 60, description ≤ 155). Never "cheap"/"cheapest" (superlatives need proof under Ads policy).
 * No-op while tyresFromGbp is null, and on any title or description the word would push over the limit.
 */
export function affordableMeta<T extends { title: string; metaDescription: string }>(entry: T, opts: { title?: boolean } = {}): T {
  return withAffordable(entry, site.trust.tyresFromGbp, opts);
}
