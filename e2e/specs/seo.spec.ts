import { test, expect } from '../fixtures/test';
import { MAIN_URL } from '../fixtures/env';
import { sitemapPaths } from '../helpers/pages';

test.describe('seo (default build: not indexable)', () => {
  test('every sitemap URL is 200 with one h1, a canonical, <60-char unique title and parseable JSON-LD', async ({ request }) => {
    const paths = await sitemapPaths(request);
    expect(paths.length).toBeGreaterThanOrEqual(27);
    const titles = new Map<string, string>();
    const problems: string[] = [];
    for (const p of paths) {
      const r = await request.get(`${MAIN_URL}${p}`);
      if (r.status() !== 200) {
        problems.push(`${p}: HTTP ${r.status()}`);
        continue;
      }
      const html = await r.text();
      const h1s = (html.match(/<h1[\s>]/g) ?? []).length;
      if (h1s !== 1) problems.push(`${p}: ${h1s} h1`);
      const canon = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
      if (!canon) problems.push(`${p}: no canonical`);
      else if (new URL(canon, MAIN_URL).pathname.replace(/\/$/, '') !== p.replace(/\/$/, '')) problems.push(`${p}: canonical ${canon}`);
      const title = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
      if (!title) problems.push(`${p}: no title`);
      if (title.length >= 60) problems.push(`${p}: title ${title.length} chars`);
      if (titles.has(title)) problems.push(`${p}: title duplicates ${titles.get(title)}`);
      titles.set(title, p);
      for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
        try {
          const j = JSON.parse(m[1].replace(/\\u003c/g, '<'));
          if (!j['@context'] && !j['@graph']) problems.push(`${p}: JSON-LD lacks @context`);
        } catch {
          problems.push(`${p}: JSON-LD does not parse`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  test('robots.txt disallows everything while not indexable', async ({ request }) => {
    const t = await (await request.get('/robots.txt')).text();
    expect(t).toMatch(/User-Agent: \*/i);
    expect(t).toMatch(/Disallow: \/\s*$/m);
    expect(t).not.toMatch(/Sitemap:/i);
  });

  test('X-Robots-Tag noindex is sent on pages, API-adjacent pages and 404s while not live', async ({ request }) => {
    for (const p of ['/', '/mobile-tyre-fitting/croydon', '/call-me-back', '/definitely-not-a-page']) {
      const r = await request.get(p);
      expect(r.headers()['x-robots-tag'], p).toMatch(/noindex/);
    }
  });

  test('unknown slugs return 404 with the helpful not-found page', async ({ page }) => {
    for (const p of ['/mobile-tyre-fitting/atlantis', '/services/teleport', '/emergency-tyre/m25/j99-j100', '/nope']) {
      const r = await page.goto(p);
      expect(r?.status(), p).toBe(404);
    }
    await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
  });

  test('/emergency-tyre redirects 308 to the M25 hub', async ({ request }) => {
    const r = await request.get('/emergency-tyre', { maxRedirects: 0 });
    expect(r.status()).toBe(308);
    expect(r.headers()['location']).toMatch(/\/emergency-tyre\/m25$/);
  });

  test('/q/* and /call-me-back* are noindex and absent from the sitemap', async ({ request }) => {
    const paths = await sitemapPaths(request);
    expect(paths.filter((p) => p.startsWith('/q/') || p.startsWith('/call-me-back') || p.startsWith('/api'))).toEqual([]);
    const html = await (await request.get('/call-me-back')).text();
    expect(html).toMatch(/<meta name="robots" content="noindex, nofollow"/);
  });

  test('every rendered phone number is inside a tel: link', async ({ page, request }) => {
    const paths = await sitemapPaths(request);
    const bad: string[] = [];
    for (const p of [...paths, '/call-me-back']) {
      await page.goto(p);
      const found = await page.evaluate(() => {
        const re = /(\+?44\s?|0)20\s?7946\s?0123/;
        const out: string[] = [];
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) {
          const el = n.parentElement!;
          if (['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue;
          if (re.test(n.textContent ?? '') && !el.closest('a[href^="tel:"]')) out.push((n.textContent ?? '').trim().slice(0, 80));
        }
        return out;
      });
      for (const f of found) bad.push(`${p}: "${f}"`);
    }
    expect(bad).toEqual([]);
  });

  test('theme-color, manifest and apple-touch-icon are present; no service worker or install prompt', async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#D7141A');
    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(manifestHref).toBeTruthy();
    const m = await request.get(manifestHref!);
    expect(m.status()).toBe(200);
    expect((await m.json()).display).toBe('browser');
    await expect(page.locator('link[rel="apple-touch-icon"]').first()).toHaveAttribute('href', /.+/);
    const sw = await page.evaluate(async () => (await navigator.serviceWorker?.getRegistrations())?.length ?? 0);
    expect(sw).toBe(0);
  });
});
