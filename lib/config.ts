// Single source of truth for business facts, queue tuning and indexability.
// Going live = edit GO_LIVE_REQUIRED fields below + env vars (see GO-LIVE.md).

/** Ofcom drama-range placeholder. The only place this number may appear outside tests (scripts/check-forbidden-text.mjs). */
export const PLACEHOLDER_PHONE = { display: '020 7946 0123', e164: '+442079460123' } as const;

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
  // Official profiles (GBP, Facebook, Yell...). schema.org sameAs when non-empty.
  sameAs: [] as readonly string[],
  // Search console verification tokens, rendered as <meta> only when set (DNS verification is preferred).
  verification: null as { google?: string; bing?: string } | null,
  registeredAddress: '137 Wills Crescent, Whitton, Hounslow, England, TW3 2JF' as string | null,
  registrationJurisdiction: 'England and Wales' as string | null,
  about: {
    intro: 'Mobile tyre fitting in London, the M25 and surrounding towns, with help arranged by phone or by requesting a callback.',
    body: 'We send mobile fitters to the vehicle rather than asking drivers to visit a garage. Tell us where the car is, what happened to the tyre and whether you are safely stopped. We discuss the work and quote before dispatch.\n\nOur London coverage includes the central and outer boroughs. The M25 guides explain junctions and safe meeting arrangements separately. On a motorway, emergency assistance and getting to a safe location come before tyre work.',
  } as { intro: string; body: string } | null,
  dispatcher: { name: null as string | null }, // null => "A dispatcher will ring 07•••412"
  rating: null as { value: number; count: number } | null, // never in schema; hidden when null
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
  reviews: [] as ReadonlyArray<{ author: string; area: string; text: string }>,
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
    bankHolidaysConfirmed: false as boolean,
    personAnswers247Confirmed: false as boolean,
    etaRangesConfirmed: false as boolean, // M25 arrival ranges remain unconfirmed.
    londonArrivalConfirmed: true as boolean, // Owner, 2026-11-16: all London, maximum 15–20 minute wait.
    motorwayPolicyConfirmed: false as boolean,
  },
  /**
   * The 20 areas on the Google Business Profile, in ROI order (roi/v2/ranking_v2.md). Plain-text coverage list only:
   * `slug` is set only where an /mobile-tyre-fitting/<slug> page exists; do not add a slug for a page that does not.
   * kind 'borough' = Greater London borough; 'district' = outside Greater London. No arrival-time claim attaches to these.
   */
  serviceAreas: [
    { name: 'Sevenoaks', kind: 'district', towns: ['Swanley', 'Otford'], gbp: true },
    { name: 'Epping Forest', kind: 'district', towns: ['Epping', 'Loughton', 'Waltham Abbey'], gbp: true },
    { name: 'Havering', kind: 'borough', towns: ['Romford', 'Upminster'], gbp: true },
    { name: 'Hillingdon', kind: 'borough', towns: [], slug: 'hillingdon', gbp: true },
    { name: 'Reigate and Banstead', kind: 'district', towns: ['Reigate', 'Redhill'], gbp: true },
    { name: 'Tandridge', kind: 'district', towns: ['Oxted', 'Caterham'], gbp: true },
    { name: 'Windsor and Maidenhead', kind: 'district', towns: ['Windsor', 'Maidenhead'], gbp: true },
    { name: 'South Bucks', kind: 'district', towns: ['Beaconsfield', 'Gerrards Cross', 'Iver'], gbp: true },
    { name: 'Gravesham', kind: 'district', towns: ['Gravesend'], gbp: true },
    { name: 'Hounslow', kind: 'borough', towns: [], slug: 'hounslow', gbp: true },
    { name: 'Dartford', kind: 'district', towns: [], gbp: true },
    { name: 'Barnet', kind: 'borough', towns: [], slug: 'barnet', gbp: true },
    { name: 'Runnymede', kind: 'district', towns: ['Egham', 'Staines', 'Chertsey'], gbp: true },
    { name: 'Enfield', kind: 'borough', towns: [], slug: 'enfield', gbp: true },
    { name: 'Bromley', kind: 'borough', towns: [], slug: 'bromley', gbp: true },
    { name: 'Guildford', kind: 'district', towns: [], gbp: true },
    { name: 'Welwyn Hatfield', kind: 'district', towns: ['Hatfield', 'Welwyn Garden City'], gbp: true },
    { name: 'Thurrock', kind: 'district', towns: ['Grays', 'Lakeside'], gbp: true },
    { name: 'Dacorum', kind: 'district', towns: ['Hemel Hempstead'], gbp: true },
    { name: 'Hertsmere', kind: 'district', towns: ['Borehamwood', 'Potters Bar'], gbp: true },
  ] as ReadonlyArray<{ name: string; kind: 'borough' | 'district' | 'corridor' | 'region'; towns: readonly string[]; slug?: string; gbp?: boolean }>,
  areaServed: [
    'Greater London',
    'North London',
    'South London',
    'East London',
    'West London',
    'Central London',
    'M25',
    'A406 North Circular',
    'Slough',
    'Spelthorne',
  ] as readonly string[],
  // Keep disabled until account-level automatic measurement is OFF and a Tag Assistant/PII
  // network audit passes. Manual URL scrubbing alone does not control Google's automatic features.
  // No enabled + reviewed + valid destination => no Google tag or consent interface.
  analytics: { enabled: false, accountReviewed: false, ga4Id: '', adsId: '' },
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

/** The company page exists only when the operator and an introduction are supplied. */
export const aboutEnabled = (facts: Pick<typeof site, 'companyNo' | 'legalName' | 'registeredAddress' | 'registrationJurisdiction' | 'about'> = site): boolean =>
  Boolean(facts.companyNo?.trim() && facts.legalName?.trim() && facts.registeredAddress?.trim() && facts.registrationJurisdiction?.trim() && facts.about?.intro.trim() && facts.about.body.trim());
