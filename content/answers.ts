import type { Faq } from './types';

/**
 * Direct answers for pages that do not pass their own `lead` (home and the hubs). ContentPage renders
 * pageAnswers[path] as the AnswerBlock when no lead is given; home renders pageAnswers['/'] under the hero.
 * Keys must never be a page that already passes a lead (services with `answer`, /prices, /faq): tests/answers.test.ts.
 */
export const pageAnswers: Partial<Record<string, Faq>> = {};
