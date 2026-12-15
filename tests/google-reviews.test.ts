import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import './helpers/render';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { site } from '@/lib/config';
import { getGoogleReviews, parseLiveResponse, snapshot } from '@/lib/google-reviews';
import { ReviewsView } from '@/components/home/Reviews';
import { RatingBadgeView } from '@/components/home/RatingBadge';

const KEY = 'test-key-not-real-0123456789';
const fixture = {
  rating: 4.8,
  userRatingCount: 31,
  googleMapsUri: 'https://maps.google.com/?cid=1',
  reviews: [
    { rating: 5, text: { text: 'Great and fast.' }, relativePublishTimeDescription: 'a month ago', authorAttribution: { displayName: 'Sam P.', uri: 'https://www.google.com/maps/contrib/1', photoUri: 'https://lh3.googleusercontent.com/x' } },
    { rating: 3, text: { text: 'Okay.' }, relativePublishTimeDescription: '2 months ago', authorAttribution: { displayName: 'Low S.', uri: 'https://www.google.com/maps/contrib/2' } },
    { rating: 5, text: { text: '  ' }, relativePublishTimeDescription: 'a week ago', authorAttribution: { displayName: 'Blank B.' } },
    { rating: 4, text: { text: 'Good service.' }, relativePublishTimeDescription: '3 months ago', authorAttribution: { displayName: 'Four F.', uri: 'javascript:alert(1)' } },
  ],
};
const placeId = site.google.placeId;

beforeEach(() => {
  (site.google as { placeId: string | null }).placeId = 'ChIJtestplace';
  vi.stubEnv('GOOGLE_PLACES_API_KEY', KEY);
});
afterEach(() => {
  (site.google as { placeId: string | null }).placeId = placeId;
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// getGoogleReviews is React.cache'd per render; outside a render it runs every call.
describe('google reviews', () => {
  it('falls back to the snapshot with no key (and never fetches)', async () => {
    vi.stubEnv('GOOGLE_PLACES_API_KEY', '');
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    const d = await getGoogleReviews();
    expect(d).toEqual(snapshot());
    expect(d.live).toBe(false);
    expect(d.rating).toEqual({ value: 5.0, count: 24 });
    expect(d.reviews).toHaveLength(8);
    expect(f).not.toHaveBeenCalled();
  });

  it('falls back with no place id', async () => {
    (site.google as { placeId: string | null }).placeId = null;
    const f = vi.fn();
    vi.stubGlobal('fetch', f);
    expect((await getGoogleReviews()).live).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });

  it('keeps author links only for Google contributor profiles', async () => {
    const mk = (uri: string) => ({ rating: 5, userRatingCount: 3, reviews: [{ rating: 5, text: { text: 'Fine.' }, authorAttribution: { displayName: 'A', uri } }] });
    const { parseLiveResponse } = await import('@/lib/google-reviews');
    expect(parseLiveResponse(mk('https://evil.example/maps/contrib/1'))?.reviews[0].authorUri).toBeNull();
    expect(parseLiveResponse(mk('http://www.google.com/maps/contrib/1'))?.reviews[0].authorUri).toBeNull();
    expect(parseLiveResponse(mk('https://www.google.com/maps/contrib/9'))?.reviews[0].authorUri).toBe('https://www.google.com/maps/contrib/9');
  });

  it('parses a live response: rating, count, 4 stars and up, non-empty text, safe author links', async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify(fixture), { status: 200 }));
    vi.stubGlobal('fetch', f);
    const d = await getGoogleReviews();
    expect(d.live).toBe(true);
    expect(d.rating).toEqual({ value: 4.8, count: 31 });
    expect(d.reviews.map((r) => r.author)).toEqual(['Sam P.', 'Four F.']);
    expect(d.reviews[0]).toMatchObject({ meta: 'a month ago', authorUri: 'https://www.google.com/maps/contrib/1', stars: 5 });
    expect(d.reviews[1].authorUri).toBeNull();
    const [url, init] = f.mock.calls[0];
    expect(url).toContain('https://places.googleapis.com/v1/places/ChIJtestplace');
    expect(init.headers['X-Goog-FieldMask']).toBe('rating,userRatingCount,reviews,googleMapsUri');
    expect(init.next.revalidate).toBe(86400);
  });

  it('parseLiveResponse rejects bad shapes; keeps the live rating when no review qualifies', () => {
    expect(parseLiveResponse({ foo: 1 })).toBeNull();
    // A valid live rating with no qualifying review keeps the live rating, with the snapshot quotes.
    const noQual = parseLiveResponse({ ...fixture, reviews: [fixture.reviews[1]] });
    expect(noQual?.rating).toEqual({ value: 4.8, count: 31 });
    expect(noQual?.reviews).toEqual(snapshot().reviews);
    // The customer's own words win over Google's translation.
    const orig = parseLiveResponse({ rating: 5, userRatingCount: 2, reviews: [{ rating: 5, text: { text: 'Very good.' }, originalText: { text: 'Bardzo dobrze.' }, authorAttribution: { displayName: 'P' } }] });
    expect(orig?.reviews[0].text).toBe('Bardzo dobrze.');
  });

  it('falls back on a timeout, a network error, a non-200 and bad JSON', async () => {
    for (const impl of [
      () => Promise.reject(new DOMException('timed out', 'TimeoutError')),
      () => Promise.reject(new Error('down')),
      () => Promise.resolve(new Response('no', { status: 500 })),
      () => Promise.resolve(new Response('{not json', { status: 200 })),
    ]) {
      vi.stubGlobal('fetch', vi.fn(impl));
      expect((await getGoogleReviews()).live).toBe(false);
    }
  });

  it('passes a 3s abort signal to fetch', async () => {
    const f = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', f);
    await getGoogleReviews();
    expect(f.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });

  it('the key never appears in rendered HTML or logs', async () => {
    const logs = [vi.spyOn(console, 'log'), vi.spyOn(console, 'warn'), vi.spyOn(console, 'error'), vi.spyOn(console, 'info')];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify(fixture), { status: 200 })));
    const live = await getGoogleReviews();
    const html = renderToStaticMarkup(createElement('div', null, createElement(ReviewsView, { data: live }), createElement(RatingBadgeView, { rating: live.rating })));
    expect(html).toContain('Reviews from Google');
    expect(html).toContain('4.8');
    expect(html).not.toContain(KEY);
    expect(html).not.toContain('googleusercontent'); // no author photos
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('x')));
    await getGoogleReviews();
    for (const l of logs) expect(JSON.stringify(l.mock.calls)).not.toContain(KEY);
  });

  it('the snapshot renders the verbatim cards, including the 4-star one', () => {
    const html = renderToStaticMarkup(createElement(ReviewsView, { data: snapshot() }));
    expect(html).toContain('realy helpful');
    expect(html).toContain('4 out of 5 stars');
    expect(html).toContain('Read all 24 reviews on Google');
  });
});
