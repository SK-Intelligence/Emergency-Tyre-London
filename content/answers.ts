import { site } from '@/lib/config';
import type { Faq } from './types';

const phone = site.phone.display;

/**
 * Short version of the motorway service policy in lib/claims.ts for direct answers.
 */
const MOTORWAY_FITTING = 'On the M25 and M4, we fit at your vehicle where safe and lawful, including suitable hard shoulders.';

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
    a: `${site.name} comes to your vehicle across Greater London, day or night. ${MOTORWAY_FITTING} Call ${phone} or message the team to agree the price before dispatch.`,
  },
  '/mobile-tyre-fitting': {
    q: 'Which areas does the mobile tyre fitter cover?',
    a: `Our mobile fitters cover Greater London and nearby towns including Slough, Sevenoaks, Epping Forest and Dartford. ${MOTORWAY_FITTING} Choose the guide for where the car is stopped or call ${phone} with your location.`,
  },
  '/services': {
    q: 'What tyre problems can a mobile fitter sort out at your car?',
    a: `A mobile fitter can repair a small tread puncture to BS AU 159, replace a damaged tyre, fit a run-flat replacement or remove a locking wheel nut. ${MOTORWAY_FITTING} We agree the price before dispatch.`,
  },
  '/emergency-tyre/m25': {
    q: 'What should I do with a flat tyre on the M25?',
    a: 'Get to relative safety if you can. If you cannot and cannot get out safely, stay belted with hazards on and call 999 for the police. Once safe, call with your location so we can assess whether to fit at your vehicle, including on a suitable hard shoulder.',
  },
};
