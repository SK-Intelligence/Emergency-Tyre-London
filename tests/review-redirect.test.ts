// /review sends customers to the Google review form. The destination is pinned as a literal here on purpose:
// there is no host allowlist (google.com/url is an open redirect), so changing site.gbp.reviewUrl must also
// mean a deliberate edit to this test, and a security review.
import { describe, expect, it } from 'vitest';
import nextConfig from '@/next.config';
import { site } from '@/lib/config';

const REVIEW_URL = 'https://g.page/r/CbbD2Yww35dSEBM/review';
const PROFILE_URL = 'https://www.google.com/maps?cid=5951470832207905718';

type Redirect = { source: string; destination: string; permanent?: boolean; has?: unknown; missing?: unknown };

describe('/review redirect', () => {
  it('is a single temporary redirect to exactly the pinned GBP review URL, with no conditions', async () => {
    const redirects = (await nextConfig.redirects!()) as Redirect[];
    const review = redirects.filter((r) => r.source === '/review');
    expect(review).toEqual([{ source: '/review', destination: REVIEW_URL, permanent: false }]);
  });

  it('config holds the pinned GBP URLs, and the public profile is in sameAs', () => {
    expect(site.gbp).toEqual({ profileUrl: PROFILE_URL, reviewUrl: REVIEW_URL });
    expect(site.sameAs).toContain(PROFILE_URL);
    // the review form is a redirect target, not an identity record
    expect(site.sameAs).not.toContain(REVIEW_URL);
  });
});
