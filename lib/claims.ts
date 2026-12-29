// Owner-claim gating (plan PR-A2a). Every business claim the owner has to stand behind is worded here
// and nowhere else: a `firm` variant (the claim as stated, numbers included) and a `hedged` variant
// (no numbers, nothing the owner has not confirmed). site.claims picks one per claim. A hedged value of
// null means "render nothing until confirmed" (the bank-holiday FAQ).
// Tests: tests/claims.test.ts (unit + source lint), tests/claims-built.test.ts (built HTML and JSON-LD).
import { site } from '@/lib/config';

export type ClaimFlags = typeof site.claims;
type Wording = { readonly firm: string; readonly hedged: string | null };
type ClaimDef = {
  readonly flag: keyof ClaimFlags;
  /** The content/factcheck.ts ownerToConfirm item this flag answers. */
  readonly ownerRow: string;
  /** Short fragments of the firm wording that must never ship while the flag is false. */
  readonly markers: readonly string[];
  readonly variants: Readonly<Record<string, Wording>>;
};

const n = site.fitterEtaMin;

const ETA_UNCONFIRMED = "We'll give you an honest arrival time on the phone.";

/** Firm M25 arrival ranges (owner, in chat, 2026-12-29: 15–20 minutes on every section; was 40–90). */
const ETA_FIRM: Readonly<Record<string, string>> = {
  'j1a-j5': 'Arrival is typically 15–20 minutes.',
  'j6-j10': 'Arrival is typically 15–20 minutes in this part of Surrey.',
  'j11-j15': 'Arrival is typically 15–20 minutes.',
  'j16-j21': 'Arrival is typically 15–20 minutes.',
  'j22-j27': 'Arrival is typically 15–20 minutes.',
  'j28-j31': 'Arrival is typically 15–20 minutes.',
};

const DISPATCH_HEDGED = 'We aim to get a fitter on the way quickly.';

/** Used on its own by the quick-help sheet (client bundle): see dispatchStepShort. */
const DISPATCH_STEP_SHORT = { firm: `within ${n} min`, hedged: 'as fast as we can' } as const;

/** The "Message our 24/7 team" copy. Its own table (not inside CLAIMS) so the quick-help client chunk can import teamMessageText without the whole claims table. */
const TEAM_MESSAGE = {
  /** Entry CTA everywhere, and the /call-me-back H1 and title. */
  label: { firm: 'Message our 24/7 team', hedged: 'Message us, day or night' },
  /** Under the entry CTA. Always says the team rings back (the ring-back disclosure before submit). */
  supportLine: { firm: 'Fast reply, day or night. We ring you back.', hedged: 'Day or night. We ring you back.' },
  /** /call-me-back/sent. */
  sent: { firm: 'Sent. The team will ring you back shortly.', hedged: 'Sent. The team will ring you back.' },
} as const;

// Built by a pure-annotated call so a client bundle that only needs dispatchStepShort drops the table.
const buildClaims = () =>
  ({
  dispatchMinutes: {
    flag: 'dispatchMinutesConfirmed',
    ownerRow: 'Dispatch within 10 minutes (site.fitterEtaMin)',
    markers: [`within ${n} min`, 'ten minutes', 'within about'],
    variants: {
      hero: { firm: `Driver dispatched within ${n} minutes of your call.`, hedged: DISPATCH_HEDGED },
      step: { firm: `Within ${n} minutes`, hedged: 'As fast as we can' },
      stepShort: DISPATCH_STEP_SHORT,
      areaEta: { firm: `Dispatch typically within ${n} minutes of your call.`, hedged: DISPATCH_HEDGED },
      m25Eta: {
        firm: `Dispatch typically within ${n} minutes of your call once you're somewhere safe.`,
        hedged: "We aim to get a fitter on the way quickly once you're somewhere safe.",
      },
      faq: { firm: `A fitter is typically dispatched within ${n} minutes of your call.`, hedged: DISPATCH_HEDGED },
      homeFaq: { firm: `We aim to dispatch a fitter within ${n} minutes of your call.`, hedged: DISPATCH_HEDGED },
      /** Mid-sentence phrase in prose intros ("a fitter is normally dispatched <phrase>"). */
      phrase: { firm: 'within ten minutes', hedged: 'without delay' },
      aboutPhrase: { firm: 'within about ten minutes', hedged: 'without delay' },
      /** Hero stat tile figure; empty when unconfirmed so the tile is omitted. */
      statTile: { firm: `${n} mins`, hedged: '' },
    },
  },
  londonArrival: {
    flag: 'londonArrivalConfirmed',
    ownerRow: 'London-wide fitter arrival: 10–15 minutes maximum',
    markers: ['10–15 minutes maximum', 'maximum 10–15 minute wait'],
    variants: {
      area: { firm: 'London fitter arrival: 10–15 minutes maximum.', hedged: ETA_UNCONFIRMED },
      home: { firm: 'Fitters across London, with a maximum 10–15 minute wait.', hedged: 'Call to confirm fitter availability near you.' },
      /** Hero stat tile figure; empty when unconfirmed so the tile is omitted. */
      statTile: { firm: '10–15 min', hedged: '' },
      faq: { firm: 'Across London, the maximum fitter wait is 10–15 minutes. On the M25 and in surrounding towns, it is typically 15–20 minutes.', hedged: 'The dispatcher confirms the arrival estimate for your location on the phone.' },
    },
  },
  townArrival: {
    flag: 'townArrivalConfirmed',
    ownerRow: 'Arrival in towns outside London: typically 15–20 minutes',
    markers: ['with you in 15–20 minutes'],
    variants: {
      area: { firm: 'We are typically with you in 15–20 minutes.', hedged: 'Outside London we typically agree the arrival arrangements with you on the phone before a fitter sets off.' },
      /** Hero stat tile figure; empty when unconfirmed so the tile is omitted. */
      statTile: { firm: '15–20 min', hedged: '' },
    },
  },
  bankHolidays: {
    flag: 'bankHolidaysConfirmed',
    ownerRow: 'Christmas Day and bank-holiday availability',
    markers: ['bank hol', 'Christmas Day'],
    variants: {
      tile: { firm: 'incl. bank hols', hedged: 'day or night' },
      faqAnswer: {
        firm: 'Yes, every day of the year, including nights, weekends and bank holidays.',
        hedged: 'Call us day or night to arrange help.',
      },
      holidayFaqQ: { firm: 'Do you work on Christmas Day and bank holidays?', hedged: null },
      holidayFaqA: { firm: "Yes. Arrival can take longer on bank holidays, and we'll tell you if so.", hedged: null },
    },
  },
  teamMessage247: {
    flag: 'teamMessage247Confirmed',
    ownerRow: 'The team is always on and replies fast to messages',
    markers: ['24/7 team', 'fast reply', 'shortly'],
    variants: TEAM_MESSAGE,
  },
  personAnswers247: {
    flag: 'personAnswers247Confirmed',
    ownerRow: 'A person answers the phone 24/7',
    markers: ['person answers', 'answered by a person', 'real person answer', 'dispatcher answers'],
    variants: {
      phoneLine: { firm: 'a real person answers, 24/7', hedged: 'open 24/7, or message our team' },
      /** Opening clause of an intro sentence (east London). */
      introAllDay: { firm: 'A dispatcher answers 24 hours a day', hedged: 'Our phone line is open 24 hours a day' },
      /** Opening clause of an intro sentence (Greenwich). */
      introDayNight: { firm: 'A dispatcher answers day and night', hedged: 'Our line is open day and night' },
      faqIntro: {
        firm: 'If yours is not here, call us: a person answers, day or night.',
        hedged: 'If yours is not here, call or message our team, day or night.',
      },
      contactH1: { firm: 'Contact us: a person answers, day or night', hedged: 'Contact us: call or message our team, day or night' },
      contactDescriptionTail: {
        firm: 'A dispatcher answers and sends a mobile tyre fitter to your car.',
        hedged: "We'll send a mobile tyre fitter to your car.",
      },
      /** Follows "Call <phone> " on the contact page. */
      contactIntroLead: { firm: 'and a dispatcher answers, every day of the year.', hedged: 'any time, day or night.' },
      /** Follows "Call <phone>" in the 24/7 service meta description. */
      serviceMetaTail: { firm: ': a real person answers.', hedged: ', or message our team.' },
      serviceIntro: {
        firm: 'Our phone is answered by a person 24 hours a day, every day, and we keep fitters available through the night across London and the M25.',
        hedged: 'Our phone line is open 24 hours a day, every day, and we keep fitters available through the night across London and the M25.',
      },
      serviceFaqQ: { firm: 'Will a real person answer at 3am?', hedged: 'What if I need help at 3am?' },
      serviceFaqA: {
        firm: 'Yes: a dispatcher, not a recorded menu.',
        hedged: 'Ring us, exactly as you would at midday. If the line is busy, the Message us button on this page gets the team to ring you back.',
      },
    },
  },
  etaRanges: {
    flag: 'etaRangesConfirmed',
    ownerRow: 'M25 arrival ranges (depend on fitter bases)',
    markers: [...new Set(Object.values(ETA_FIRM).map((s) => /\d+–\d+ minutes/.exec(s)![0]))],
    variants: Object.fromEntries(Object.entries(ETA_FIRM).map(([slug, firm]) => [slug, { firm, hedged: ETA_UNCONFIRMED }])),
  },
  motorwayPolicy: {
    flag: 'motorwayPolicyConfirmed',
    ownerRow: 'Policy: fit at the vehicle on covered motorways where safe and lawful',
    markers: ['we can fit a replacement tyre on the hard shoulder', 'with traffic protection when required. Tell us'],
    variants: {
      m25Policy: {
        firm: 'We come to your vehicle on covered motorways, including suitable hard shoulders. We can fit a replacement where access and conditions allow us to work safely and lawfully, with traffic protection when required. Tell us where you are stopped and follow any police or National Highways instructions.',
        hedged: 'Tell us where your vehicle is stopped. The team will assess access and confirm where a fitter can work safely and lawfully.',
      },
      /** Opening service promise on the motorway call-out page. */
      serviceIntroClause: {
        firm: 'Our mobile fitters come to your vehicle on the M25, M4 and other covered motorways around London. If the location is suitable, we can fit a replacement tyre on the hard shoulder.',
        hedged: 'Call us with your exact motorway breakdown location so we can assess access and confirm the fitting arrangements.',
      },
      serviceFaqA: {
        firm: 'Yes. Tell us exactly where you are stopped. We attend hard shoulders and can fit a replacement at your vehicle when the fitter can work safely and lawfully. Follow police or National Highways instructions if they are managing the incident.',
        hedged: 'Tell us which motorway, direction and junction you are near. We will confirm whether a fitter can safely and lawfully work at your location.',
      },
      otherMotorwaysTail: {
        firm: 'including at your vehicle on the motorway where fitting is safe and lawful.',
        hedged: 'and confirm which locations a fitter can safely reach.',
      },
      faqPageAnswer: {
        firm: 'Yes. We attend the M25, M4 and other covered motorways, and can fit a replacement at your vehicle on a suitable hard shoulder where it is safe and lawful to work. Call with your exact location so we can assess it.',
        hedged: 'Call with your exact location so we can assess whether a fitter can work safely and lawfully there. See our motorway page for the breakdown safety steps.',
      },
    },
  },
  }) as const satisfies Readonly<Record<string, ClaimDef>>;

export const CLAIMS = /* @__PURE__ */ buildClaims();

export type ClaimKey = keyof typeof CLAIMS;

function wording(key: ClaimKey, variant: string): Wording {
  const w = (CLAIMS[key].variants as Readonly<Record<string, Wording>>)[variant];
  if (!w) throw new Error(`lib/claims.ts: unknown variant ${key}.${variant}`);
  return w;
}

/** The wording to render, or null when the claim is unconfirmed and has no hedged form (render nothing). */
export function optionalClaim(key: ClaimKey, variant: string, flags: ClaimFlags = site.claims): string | null {
  const w = wording(key, variant);
  return flags[CLAIMS[key].flag] ? w.firm : w.hedged;
}

/** The wording to render for a claim that always has a hedged form. */
export function claim(key: ClaimKey, variant: string, flags: ClaimFlags = site.claims): string {
  const text = optionalClaim(key, variant, flags);
  if (text === null) throw new Error(`lib/claims.ts: ${key}.${variant} has no hedged wording; use optionalClaim`);
  return text;
}

/**
 * "Fitter dispatched · <this>" in the quick-help sheet. Kept apart from CLAIMS so the client chunk carries
 * this one string pair, not every claim's firm wording.
 */
export function dispatchStepShort(flags: ClaimFlags = site.claims): string {
  return flags.dispatchMinutesConfirmed ? DISPATCH_STEP_SHORT.firm : DISPATCH_STEP_SHORT.hedged;
}

/** One "Message our 24/7 team" string for the quick-help client chunk and the CTA notes: no CLAIMS table. */
export function teamMessageText(variant: keyof typeof TEAM_MESSAGE, flags: ClaimFlags = site.claims): string {
  return flags.teamMessage247Confirmed ? TEAM_MESSAGE[variant].firm : TEAM_MESSAGE[variant].hedged;
}

/** The Christmas Day and bank holidays FAQ, only when bankHolidaysConfirmed. */
export function bankHolidayFaq(flags: ClaimFlags = site.claims): { q: string; a: string } | null {
  const q = optionalClaim('bankHolidays', 'holidayFaqQ', flags);
  const a = optionalClaim('bankHolidays', 'holidayFaqA', flags);
  return q && a ? { q, a } : null;
}

/** Every firm string (variants and markers) of one claim: what must not ship while its flag is false. */
export function firmStrings(key: ClaimKey): string[] {
  const c = CLAIMS[key];
  return [...Object.values(c.variants as Readonly<Record<string, Wording>>).map((w) => w.firm), ...c.markers];
}

/** Every hedged string of one claim (nulls dropped). */
export function hedgedStrings(key: ClaimKey): string[] {
  return Object.values(CLAIMS[key].variants as Readonly<Record<string, Wording>>)
    .map((w) => w.hedged)
    .filter((h): h is string => h !== null);
}
