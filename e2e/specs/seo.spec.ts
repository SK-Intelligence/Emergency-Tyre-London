import { test, expect } from '../fixtures/test';
import { MAIN_URL } from '../fixtures/env';
import { site } from '../../lib/config';
import { sitemapPaths } from '../helpers/pages';

test.describe('seo (site is live: indexable build)', () => {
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
      else if (canon !== `${site.domain}${p === '/' ? '' : p}` && canon !== `${site.domain}${p}`) problems.push(`${p}: canonical ${canon}`);
      if (!/<meta name="robots" content="index, follow"/.test(html)) problems.push(`${p}: not index, follow`);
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

  test('robots.txt allows crawling, blocks /api/ and lists the sitemap on the live domain; /call-me-back and /q/ rely on noindex, not Disallow', async ({ request }) => {
    const t = await (await request.get('/robots.txt')).text();
    expect(t).toMatch(/Allow: \//);
    expect(t).not.toMatch(/Disallow: \/\s*$/m);
    expect(t).toContain('Disallow: /api/');
    for (const p of ['/call-me-back', '/q/']) expect(t).not.toContain(`Disallow: ${p}`);
    expect(t).toContain(`Sitemap: ${site.domain}/sitemap.xml`);
    expect(t).toMatch(/^User-agent: OAI-SearchBot$/im);
    // a named group does not inherit `*`: every group must repeat the disallows
    const groups = t.split(/\n\s*\n/).filter((g) => /^User-agent:/im.test(g));
    expect(groups.length).toBeGreaterThan(1);
    for (const g of groups) expect(g, g.split('\n')[0]).toContain('Disallow: /api/');
  });

  test('/llms.txt is plain text and lists exactly the sitemap URLs', async ({ request }) => {
    const r = await request.get('/llms.txt');
    expect(r.status()).toBe(200);
    expect(r.headers()['content-type']).toMatch(/^text\/plain/);
    const urls = [...(await r.text()).matchAll(/\]\((https?:\/\/[^)]+)\)/g)].map((m) => m[1]);
    const xml = await (await request.get('/sitemap.xml')).text();
    const locs = new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
    expect(new Set(urls).size, 'llms.txt lists a URL twice').toBe(urls.length);
    expect([...urls].sort()).toEqual([...locs].sort());
  });

  test('footer nav links to services, safety and the M25 hub', async ({ page }) => {
    await page.goto('/');
    const nav = page.getByRole('navigation', { name: 'Footer' });
    for (const href of ['/services', '/safety', '/emergency-tyre/m25']) await expect(nav.locator(`a[href="${href}"]`), href).toHaveCount(1);
  });

  test('sitemap URLs are all absolute on the live domain', async ({ request }) => {
    const xml = await (await request.get('/sitemap.xml')).text();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.length).toBeGreaterThanOrEqual(27);
    expect(locs.filter((l) => !l.startsWith(`${site.domain}/`) && l !== site.domain)).toEqual([]);
  });

  test('no X-Robots-Tag on content pages and 404s, but noindex stays on /call-me-back', async ({ request }) => {
    for (const p of ['/', '/mobile-tyre-fitting/croydon', '/definitely-not-a-page']) {
      expect((await request.get(p)).headers()['x-robots-tag'], p).toBeUndefined();
    }
    const cmb = await request.get('/call-me-back');
    expect(await cmb.text()).toMatch(/<meta name="robots" content="noindex, nofollow"/);
    expect(cmb.headers()['x-robots-tag'] ?? '').toMatch(/noindex/);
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
    for (const p of ['/q/anything', '/call-me-back']) {
      expect((await request.get(p)).headers()['x-robots-tag'] ?? '', p).toMatch(/noindex/);
    }
  });

  test('every rendered phone number is inside a tel: link', async ({ page, request }) => {
    const paths = await sitemapPaths(request);
    const bad: string[] = [];
    for (const p of [...paths, '/call-me-back']) {
      await page.goto(p);
      const found = await page.evaluate(() => {
        const re = /(\+?44\s?|0)7882\s?375\s?227/;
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


test('home exposes every service and coverage page with the planned content sections', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveText('Emergency tyre fitting in London, 24/7');
  for (const heading of ['Tyre services', 'Areas we cover', 'How emergency tyre pricing works', 'Flat tyre on the M25? Safety comes first', 'Repair or replacement: what needs checking']) {
    await expect(page.getByRole('heading', { name: heading, exact: true })).toHaveCount(1);
  }
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const childPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
    .filter((p) => /^\/(?:services|mobile-tyre-fitting|emergency-tyre\/m25)\//.test(p));
  // Other-area chips (boroughs, districts, A406) and the towns up to the Midlands each sit in a closed <details> on first paint: every link must be in the HTML, and visible once it is opened.
  for (const path of childPaths) await expect(page.locator(`main a[href="${path}"]`).first(), path).toBeAttached();
  await page.getByText(/^Show all \d+ more areas$/).click();
  await page.getByText(/^Show all \d+ towns$/).click();
  for (const path of childPaths) await expect(page.locator(`main a[href="${path}"]`).first(), path).toBeVisible();
});

test('service, coverage and contact hubs render their individual explainers', async ({ page }) => {
  for (const [path, heading] of [['/services', 'What to have ready'], ['/mobile-tyre-fitting', 'Help us find a safe approach'], ['/contact', 'What the dispatcher needs']]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
});
