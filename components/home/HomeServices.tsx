import { homeSections } from '@/content/pages';
import { servicePath } from '@/lib/routes';

export function HomeServices() {
  const section = homeSections.services;
  return (
    <section aria-labelledby="services-h2" className="mx-auto max-w-6xl px-4 pt-8">
      <h2 id="services-h2" className="m-0 mb-3 text-[1.5rem] md:text-3xl">{section.heading}</h2>
      <p className="mt-0 max-w-[65ch] text-[1.0625rem] leading-relaxed">{section.intro}</p>
      <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {section.cards.map((card) => (
          <li key={card.slug} className="rounded-xl bg-surface px-4 py-3 md:p-4">
            <h3 className="m-0 text-lg md:text-xl"><a href={servicePath(card.slug)} className="inline-flex min-h-12 items-center text-ink underline underline-offset-4">{card.heading}</a></h3>
            <p className="mb-0 mt-1 line-clamp-2 leading-relaxed text-muted md:mt-2 md:line-clamp-none">{card.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
