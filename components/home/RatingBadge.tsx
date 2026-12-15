import { site } from '@/lib/config';
import { getGoogleReviews } from '@/lib/google-reviews';

const STAR = 'M12 2.5l2.9 6.2 6.7.8-5 4.6 1.4 6.7L12 17.4 6 20.8l1.4-6.7-5-4.6 6.7-.8L12 2.5z';

/** Five filled stars (static SVG, no font or image request). */
export function Stars({ className = 'size-4', count = 5 }: { className?: string; count?: number }) {
  return (
    <span aria-hidden="true" className="inline-flex shrink-0 gap-0.5 text-[#f5a300]">
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" focusable="false" className={className} fill={i < count ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
          <path d={STAR} />
        </svg>
      ))}
    </span>
  );
}

/**
 * Compact "5.0 on Google · 24 reviews" pill. A plain link to the public Google listing (new tab, no widget, no script).
 * Visual only: the rating is never put into JSON-LD. Renders nothing while there is no rating or site.gbp is null.
 */
export function RatingBadgeView({ rating, className = '' }: { rating: { value: number; count: number } | null; className?: string }) {
  const r = rating;
  if (!r || !site.gbp) return null;
  return (
    <p className={`m-0 ${className}`}>
      <a
        href={site.gbp.profileUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Rated ${r.value.toFixed(1)} out of 5 on Google from ${r.count} reviews (opens Google in a new tab)`}
        className="inline-flex min-h-12 max-w-full items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[0.9375rem] font-extrabold leading-tight !text-ink no-underline shadow-sm active:bg-surface"
      >
        <Stars />
        <span>
          {r.value.toFixed(1)} <span className="font-semibold">on Google · {r.count} reviews</span>
        </span>
      </a>
    </p>
  );
}

/** Server component: live rating when configured, else the snapshot (lib/google-reviews.ts). */
export async function RatingBadge({ className }: { className?: string }) {
  const { rating } = await getGoogleReviews();
  return <RatingBadgeView rating={rating} className={className} />;
}
