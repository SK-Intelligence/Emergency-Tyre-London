import 'server-only';
import { cache } from 'react';
import { z } from 'zod';
import { site } from '@/lib/config';

/**
 * Google reviews for the pages: live from Places API (New) Place Details when configured, else the static snapshot
 * in lib/config.ts. Server-only: the key never reaches the browser, and the browser loads no Google script or image.
 * Shape checked against https://developers.google.com/maps/documentation/places/web-service/place-details
 * (fields: rating, userRatingCount, reviews[].{rating,text.text,relativePublishTimeDescription,authorAttribution.{displayName,uri}}, googleMapsUri).
 * Never throws: any failure (no key, no place id, timeout, non-200, bad JSON) returns the snapshot.
 */
export type ReviewItem = {
  author: string;
  /** Link to the reviewer's Google profile (live mode only). */
  authorUri: string | null;
  /** Relative time ("a month ago") in live mode, the place the customer names in the snapshot. */
  meta: string | null;
  stars: number;
  text: string;
};
export type ReviewsData = {
  rating: { value: number; count: number } | null;
  reviews: ReadonlyArray<ReviewItem>;
  live: boolean;
};

export const REVIEWS_REVALIDATE_SEC = 86400;
export const REVIEWS_TIMEOUT_MS = 3000;
const FIELD_MASK = 'rating,userRatingCount,reviews,googleMapsUri';
const MIN_STARS = 4;

const LiveSchema = z.object({
  rating: z.number().min(1).max(5),
  userRatingCount: z.number().int().positive(),
  reviews: z
    .array(
      z.object({
        rating: z.number().min(1).max(5),
        text: z.object({ text: z.string().max(4000) }).optional(),
        originalText: z.object({ text: z.string().max(4000) }).optional(),
        relativePublishTimeDescription: z.string().optional(),
        authorAttribution: z.object({ displayName: z.string().min(1).max(120), uri: z.string().max(500).optional() }),
      }),
    )
    .optional(),
});

/** Only Google's own contributor-profile links are kept; anything else renders as plain text. */
function isGoogleProfile(u: string): boolean {
  try {
    const x = new URL(u);
    return x.protocol === 'https:' && x.hostname === 'www.google.com' && x.pathname.startsWith('/maps/contrib/');
  } catch {
    return false;
  }
}

export function snapshot(): ReviewsData {
  return {
    rating: site.rating,
    reviews: site.reviews.map((r) => ({ author: r.author, authorUri: null, meta: r.where, stars: r.stars, text: r.text })),
    live: false,
  };
}

/** Pure: Places response body -> display data, or null when it is unusable (caller falls back). */
export function parseLiveResponse(body: unknown): ReviewsData | null {
  const parsed = LiveSchema.safeParse(body);
  if (!parsed.success) return null;
  const d = parsed.data;
  const reviews: ReviewItem[] = [];
  for (const r of (d.reviews ?? []).slice(0, 10)) {
    // originalText is the customer's own words; text may be Google's translation into en-GB.
    const text = (r.originalText?.text ?? r.text?.text ?? '').trim();
    if (r.rating < MIN_STARS || !text) continue;
    const uri = r.authorAttribution.uri;
    reviews.push({
      author: r.authorAttribution.displayName,
      authorUri: uri && isGoogleProfile(uri) ? uri : null,
      meta: r.relativePublishTimeDescription?.trim() || null,
      stars: Math.round(r.rating),
      text,
    });
  }
  const rating = { value: Math.round(d.rating * 10) / 10, count: d.userRatingCount };
  // The live rating always wins, so the site never shows an older (better) figure than Google does.
  // If no live review qualifies, the verbatim snapshot quotes are shown under the live rating.
  return { rating, reviews: reviews.length ? reviews : snapshot().reviews, live: true };
}

/** Cache tag on the Places fetch, so /api/revalidate can drop it after a deploy. */
export const REVIEWS_TAG = 'google-reviews';

async function load(): Promise<ReviewsData> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = site.google.placeId;
  if (!key || !placeId) return snapshot();
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en-GB`, {
      headers: { 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': FIELD_MASK },
      signal: AbortSignal.timeout(REVIEWS_TIMEOUT_MS), // first fetch only: Next drops the signal on background revalidation
      next: { revalidate: REVIEWS_REVALIDATE_SEC, tags: [REVIEWS_TAG] },
    });
    if (!res.ok) {
      console.warn('[google-reviews] places fetch non-200', res.status);
      return snapshot();
    }
    return parseLiveResponse(await res.json()) ?? snapshot();
  } catch (e) {
    // Log only the error name (e.g. TimeoutError), never the error, request or headers: they carry the key.
    console.warn('[google-reviews] places fetch failed', e instanceof Error ? e.name : 'unknown');
    return snapshot();
  }
}

/** Deduplicated per render, so the hero badge and the reviews section share one fetch. */
export const getGoogleReviews = cache(load);
