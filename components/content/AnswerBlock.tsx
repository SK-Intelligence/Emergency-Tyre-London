import type { Faq } from '@/content/types';
import { linkPhones } from './linkPhones';

/** Visible question-led direct answer (1-3 sentences) at the top of a page body. Plain copy: no extra markup or schema. */
export function AnswerBlock({ answer }: { answer: Faq }) {
  return (
    <section data-answer-block aria-labelledby="answer-heading" className="answer-block rounded-xl bg-surface px-4 py-4 md:max-w-[70ch] md:p-6">
      <h2 id="answer-heading" className="m-0 mb-2 text-[1.25rem] md:text-2xl">{answer.q}</h2>
      <p className="m-0 max-w-[65ch] text-[1.0625rem] leading-relaxed">{linkPhones(answer.a)}</p>
    </section>
  );
}
