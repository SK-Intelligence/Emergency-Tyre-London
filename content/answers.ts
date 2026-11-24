import { site } from '@/lib/config';
import type { Faq } from './types';

const phone = site.phone.display;

/**
 * Direct answers for pages that do not pass their own `lead` (home and the hubs). ContentPage renders
 * pageAnswers[path] as the AnswerBlock when no lead is given; home renders pageAnswers['/'] under the hero.
 * Keys must never be a page that already passes a lead (services with `answer`, /prices, /faq): tests/answers.test.ts.
 * Hand-written (GEO L4.1): 40-60 words, facts already on the site only, firm owner claims only through lib/claims.ts.
 * Home carries no arrival or dispatch time: its FAQ "How fast can you get to me?" answers that.
 */
export const pageAnswers: Partial<Record<string, Faq>> = {
  '/': {
    q: 'Who can fix a flat or blown tyre in London at night?',
    a: `${site.name} sends a mobile fitter to your car, day or night, anywhere in Greater London and on the M25. Call ${phone} or request a callback, and the price is agreed on the phone before a fitter travels. Common tyre sizes are carried on the van.`,
  },
  '/mobile-tyre-fitting': {
    q: 'Which areas does the mobile tyre fitter cover?',
    a: `Our mobile fitters cover all of Greater London, from the centre to the outer boroughs, plus the M25 and towns beyond it such as Slough, Sevenoaks, Epping Forest and Dartford. Choose the guide for where the car is stopped now, or call ${phone} and say which road you are on.`,
  },
  '/services': {
    q: 'What tyre problems can a mobile fitter sort out at your car?',
    a: 'A mobile fitter can repair a small tread puncture to BS AU 159, replace a blown or damaged tyre, fit a run-flat replacement and remove a locking wheel nut when the key is lost. On the M25 we arrange to meet you somewhere safe. The price is agreed on the phone before dispatch.',
  },
  '/emergency-tyre/m25': {
    q: 'What should I do with a flat tyre on the M25?',
    a: 'Leave at the next exit or services if you can. If not, stop as far left as possible with hazards on, get out away from traffic only if it is safe and wait behind the barrier; if you cannot get out, stay belted in and call 999. Once safe, give us the road, direction of travel and nearest junction.',
  },
};
