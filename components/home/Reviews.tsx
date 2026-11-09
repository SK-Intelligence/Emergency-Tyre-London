import { site } from '@/lib/config';

/** Hidden entirely while site.reviews is empty (no fake testimonials). */
export function Reviews() {
  if (site.reviews.length === 0) return null;
  return (
    <section aria-labelledby="reviews-h2" className="mx-auto max-w-6xl px-4 pt-8">
      <h2 id="reviews-h2" className="m-0 mb-3 text-[1.5rem] md:text-3xl">What drivers say</h2>
      <ul className="m-0 grid list-none gap-2 p-0 md:grid-cols-2 md:gap-4">
        {site.reviews.map((r) => (
          <li key={`${r.author}-${r.area}`} className="rounded-xl bg-surface p-4">
            <blockquote className="m-0 text-[0.9375rem]">{r.text}</blockquote>
            <p className="mb-0 mt-2 text-[0.875rem] font-extrabold">
              <span aria-label="5 out of 5 stars">{'★★★★★'}</span> &middot; {r.author}, {r.area}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
