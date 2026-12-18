import type { Faq } from '@/content/types';
import { linkPhones } from './linkPhones';

/** Native <details> accordion: zero JS, 48px+ summaries, +/- indicator drawn in CSS. */
export function FaqList({ faqs, heading = 'Questions', headingLevel = 2, id }: { faqs: ReadonlyArray<Faq>; heading?: string; headingLevel?: 2 | 3; id?: string }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <section id={id} aria-label={heading} className="faq-list scroll-mt-28">
      <H className="m-0 mb-1 text-[1.5rem] md:text-3xl">{heading}</H>
      <div className="border-t border-line">
        {faqs.map((f) => (
          <details key={f.q} data-ga-faq className="group border-b border-line">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-2 text-base font-extrabold [&::-webkit-details-marker]:hidden">
              {f.q}
              <span aria-hidden="true" className="shrink-0 text-2xl leading-none group-open:hidden">+</span>
              <span aria-hidden="true" className="hidden shrink-0 text-2xl leading-none group-open:inline">{'−'}</span>
            </summary>
            <p className="m-0 pb-4 pr-8 text-[0.9375rem] text-muted">{linkPhones(f.a)}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
