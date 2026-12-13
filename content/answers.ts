import { site } from '@/lib/config';
import type { Faq } from './types';

const phone = site.phone.display;

/**
 * What we do on the M25: "we arrange to meet you somewhere safe". motorwayPolicyConfirmed is true (owner, 2026-12-13),
 * so the firm lib/claims.ts motorwayPolicy wording applies elsewhere (we don't change tyres on a live hard shoulder,
 * in an emergency area or in a live lane); this short phrase is consistent with it and carries no extra claim.
 */
const M25_MEET = 'we arrange to meet you somewhere safe';

/**
 * Direct answers for pages that do not pass their own `lead` (home and the hubs). ContentPage renders
 * pageAnswers[path] as the AnswerBlock when no lead is given; home renders pageAnswers['/'] under the hero.
 * Keys must never be a page that already passes a lead (services with `answer`, /prices, /faq): tests/answers.test.ts.
 * Hand-written (GEO L4.1): 40-60 words, facts already on the site only, firm owner claims only through lib/claims.ts.
 * Home carries no arrival or dispatch time: its FAQ "How fast can you get to me?" answers that.
 * M25 safety steps: Highway Code rule 277 as worded in content/m25.ts m25Guide.steps, content/pages.ts safetyPage and
 * services.ts motorway-m25-callout (content/factcheck.ts rule-277 rows, status checked).
 */
export const pageAnswers: Partial<Record<string, Faq>> = {
  '/': {
    q: 'Who can fix a flat or blown tyre in London at night?',
    a: `${site.name} sends a mobile fitter to you, day or night, anywhere in Greater London; on the M25 ${M25_MEET}. Call ${phone} or message the team, and the price is agreed on the phone before a fitter travels.${site.trust.tyresFromGbp ? ` Tyres start from £${site.trust.tyresFromGbp}, depending on size and brand.` : ''}`,
  },
  '/mobile-tyre-fitting': {
    q: 'Which areas does the mobile tyre fitter cover?',
    a: `Our mobile fitters cover all of Greater London, from the centre to the outer boroughs, plus the M25 and towns beyond it such as Slough, Sevenoaks, Epping Forest and Dartford. Choose the guide for where the car is stopped now, or call ${phone} and say which road you are on.`,
  },
  '/services': {
    q: 'What tyre problems can a mobile fitter sort out at your car?',
    a: `A mobile fitter can repair a small tread puncture to BS AU 159, replace a blown or damaged tyre, fit a run-flat replacement and remove a locking wheel nut when the key is lost. On the M25 ${M25_MEET}. The price is agreed on the phone before dispatch.`,
  },
  '/emergency-tyre/m25': {
    q: 'What should I do with a flat tyre on the M25?',
    a: `Leave at the next exit or services; never change the tyre on the motorway. Otherwise stop on the hard shoulder or in an emergency area with hazards on, exit by the left-hand doors and wait behind the barrier. If that isn't safe, stay belted in and call 999; once safe, call us and ${M25_MEET}.`,
  },
};
