// Runs only with E2E_LIVE=1 against a NEXT_PUBLIC_SITE_LIVE=1 + NEXT_PUBLIC_SITE_URL=http://localhost:3000 build.
import { test, expect } from '../fixtures/test';

test.describe('seo (live build)', () => {
  test('robots.txt allows crawling, blocks /api/ and lists the sitemap; /call-me-back and /q/ rely on noindex, not Disallow', async ({ request }) => {
    const t = await (await request.get('/robots.txt')).text();
    expect(t).toMatch(/Allow: \//);
    expect(t).toContain('Disallow: /api/');
    for (const p of ['/call-me-back', '/q/']) expect(t).not.toContain(`Disallow: ${p}`);
    expect(t).toMatch(/Sitemap: http:\/\/localhost:3000\/sitemap\.xml/);
  });

  test('no X-Robots-Tag on content pages but noindex stays on /call-me-back', async ({ request }) => {
    expect((await request.get('/')).headers()['x-robots-tag']).toBeUndefined();
    const html = await (await request.get('/')).text();
    expect(html).toMatch(/<meta name="robots" content="index, follow"/);
    const cmb = await request.get('/call-me-back');
    expect(await cmb.text()).toMatch(/<meta name="robots" content="noindex, nofollow"/);
    expect(cmb.headers()['x-robots-tag'] ?? '').toMatch(/noindex/);
  });

  test('canonical points at the local origin in the live build', async ({ request }) => {
    const html = await (await request.get('/mobile-tyre-fitting/croydon')).text();
    expect(html).toMatch(/<link rel="canonical" href="http:\/\/localhost:3000\/mobile-tyre-fitting\/croydon"/);
  });
});
