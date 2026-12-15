import { site } from '@/lib/config';
import { getGoogleReviews, type ReviewsData } from '@/lib/google-reviews';
import { Stars } from './RatingBadge';

const LINK =
  'inline-flex min-h-12 items-center justify-center rounded-xl border-2 border-ink px-4 text-[0.9375rem] font-extrabold text-ink no-underline active:bg-surface';

/**
 * Real Google reviews, copied verbatim from the listing (lib/config.ts). Phones: a horizontal snap scroller, so
 * the first card peeks in from the right; desktop: a grid. Static server markup, no widget, no JSON-LD.
 * Hidden entirely when there are no reviews to show.
 */
export function ReviewsView({ data }: { data: ReviewsData }) {
  if (data.reviews.length === 0) return null;
  const r = data.rating;
  return (
    <section id="reviews" aria-labelledby="reviews-h2" className="mx-auto max-w-6xl scroll-mt-4 px-4 pt-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <h2 id="reviews-h2" className="m-0 text-[1.5rem] md:text-3xl">What drivers say</h2>
        {r ? (
          <p className="m-0 flex flex-wrap items-center gap-x-2 text-[0.9375rem] font-extrabold">
            <Stars className="size-5" />
            {r.value.toFixed(1)} <span className="font-semibold text-muted">on Google · {r.count} reviews</span>
          </p>
        ) : null}
      </div>
      <ul
        tabIndex={0}
        aria-label="Google reviews, scroll sideways"
        className="-mx-4 mb-0 mt-3 flex list-none snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-4 p-0 px-4 pb-3 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 md:pb-0 lg:grid-cols-4"
      >
        {data.reviews.map((rv, i) => (
          <li key={`${rv.author}-${i}`} className="relative flex w-[82%] max-w-[22rem] shrink-0 snap-start flex-col rounded-xl bg-surface p-4 md:w-auto md:max-w-none">
            <p className="m-0 flex items-center gap-2">
              <Stars className="size-4" count={rv.stars} />
              <span className="sr-only">{rv.stars} out of 5 stars</span>
            </p>
            <blockquote className="m-0 mt-2 flex-1 text-[0.9375rem] leading-snug">{rv.text}</blockquote>
            <p className="mb-0 mt-3 text-[0.875rem] font-extrabold">
              {rv.authorUri ? (
                <a href={rv.authorUri} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center text-ink">
                  {rv.author}
                </a>
              ) : (
                rv.author
              )}
              {rv.meta ? <span className="font-semibold text-muted"> · {rv.meta}</span> : null}
            </p>
          </li>
        ))}
      </ul>
      <p className="mb-0 mt-2 text-[0.8125rem] text-muted">Reviews from Google</p>
      {site.gbp ? (
        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:gap-3">
          <a href={site.gbp.profileUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
            Read all {r ? `${r.count} ` : ''}reviews on Google
          </a>
          <a href={site.gbp.reviewUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
            Leave a review
          </a>
        </div>
      ) : null}
    </section>
  );
}

/** Server component: live reviews when configured, else the verbatim snapshot (lib/google-reviews.ts). */
export async function Reviews() {
  return <ReviewsView data={await getGoogleReviews()} />;
}
