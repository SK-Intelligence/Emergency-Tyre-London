// Monthly heartbeat, HTTP checks (no browser): health, key pages, sitemap/robots/llms.txt, canonical and
// indexing, JSON-LD, the OG image, phone and WhatsApp links, and the tracking guard. Read-only GETs.
// Uses the guarded test (guard.ts) like every heartbeat spec, so no check can ever send a callback.
import type { APIRequestContext } from '@playwright/test';
import { test, expect } from './guard';
import { site } from '../../lib/config';

const BUSINESS_TEL = `tel:${site.phone.e164}`;
const EXPECT_REDIS = process.env.HEARTBEAT_EXPECT_REDIS || 'up';

const KEY_PAGES = [
  '/',
  '/mobile-tyre-fitting',
  '/mobile-tyre-fitting/croydon',
  '/mobile-tyre-fitting/barnet',
  '/mobile-tyre-fitting/hounslow',
  '/emergency-tyre/m25',
  '/emergency-tyre/m25/j11-j15',
  '/services/motorway-m25-callout',
  '/services/m4-emergency-tyre-fitting',
  '/find-my-tyre-size',
  '/tyre-size-guide',
  '/privacy',
  '/about',
  '/call-me-back',
];

type Page = { path: string; status: number; html: string; robotsHeader: string };

// 429 (rate limited) and 503 (busy) are retried twice with a short backoff before they count as failures.
// Anything else, 403 included, fails at once.
const RETRYABLE = new Set([429, 503]);
async function getWithRetry(request: APIRequestContext, path: string) {
  for (let attempt = 0; ; attempt++) {
    const r = await request.get(path, { maxRedirects: 0 });
    if (!RETRYABLE.has(r.status()) || attempt >= 2) return r;
    const retryAfter = Number(r.headers()['retry-after']);
    await new Promise((done) => setTimeout(done, Math.min(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 2000 * (attempt + 1), 10_000)));
  }
}

// Every sitemap page is fetched once and shared by the checks below (one worker, one file).
let crawl: Promise<{ paths: string[]; pages: Page[] }> | undefined;
function crawlSitemap(request: APIRequestContext) {
  crawl ??= (async () => {
    const xml = await (await request.get('/sitemap.xml')).text();
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    const pages: Page[] = [];
    const queue = [...paths];
    const worker = async () => {
      for (let p = queue.shift(); p !== undefined; p = queue.shift()) {
        const r = await getWithRetry(request, p);
        pages.push({ path: p, status: r.status(), html: r.status() === 200 ? await r.text() : '', robotsHeader: r.headers()['x-robots-tag'] ?? '' });
      }
    };
    // Four at a time: quick, and well inside the site's per-IP limits.
    await Promise.all([worker(), worker(), worker(), worker()]);
    return { paths, pages };
  })();
  return crawl;
}

const canonicalOf = (html: string) => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const expectedCanonical = (path: string) => (path === '/' ? site.domain : `${site.domain}${path}`);

test.describe('heartbeat: health', () => {
  test('/api/health reports ok, is not cached, and Redis is in the expected state', async ({ request }) => {
    const r = await request.get('/api/health');
    expect(r.status()).toBe(200);
    expect(r.headers()['cache-control']).toContain('no-store');
    const body = await r.json();
    expect(body.ok).toBe(true);
    expect(body.redis).toBe(EXPECT_REDIS);
    expect(typeof body.version).toBe('string');
    expect(body.version.trim()).not.toBe('');
  });
});

test.describe('heartbeat: key pages', () => {
  for (const path of KEY_PAGES) {
    test(`${path} answers 200 without a redirect`, async ({ request }) => {
      const r = await request.get(path, { maxRedirects: 0 });
      expect(r.status()).toBe(200);
      expect(r.headers()['content-type']).toContain('text/html');
    });
  }

  test('an unknown page answers 404', async ({ request }) => {
    expect((await request.get('/heartbeat-no-such-page', { maxRedirects: 0 })).status()).toBe(404);
  });
});

test.describe('heartbeat: crawl files', () => {
  test('robots.txt allows crawling, keeps /api/ out and lists the sitemap', async ({ request }) => {
    const r = await request.get('/robots.txt');
    expect(r.status()).toBe(200);
    const txt = await r.text();
    expect(txt).toMatch(/^User-Agent: \*$/m);
    expect(txt).not.toMatch(/^Disallow:\s*\/\s*$/m);
    expect(txt).toMatch(/^Disallow: \/api\/$/m);
    expect(txt).toContain(`Sitemap: ${site.domain}/sitemap.xml`);
  });

  test('sitemap.xml is a urlset of unique URLs on the public domain', async ({ request }) => {
    const r = await request.get('/sitemap.xml');
    expect(r.status()).toBe(200);
    expect(r.headers()['content-type']).toMatch(/xml/);
    const xml = await r.text();
    expect(xml).toMatch(/^<\?xml[^>]*\?>\s*<urlset[^>]*xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/);
    expect(xml.trim()).toMatch(/<\/urlset>$/);
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs.length).toBeGreaterThanOrEqual(80);
    expect(new Set(locs).size).toBe(locs.length);
    for (const loc of locs) expect(loc.startsWith(site.domain), loc).toBe(true);
  });

  test('llms.txt is plain text naming the business and its phone number', async ({ request }) => {
    const r = await request.get('/llms.txt');
    expect(r.status()).toBe(200);
    expect(r.headers()['content-type']).toContain('text/plain');
    const txt = await r.text();
    expect(txt.startsWith(`# ${site.name}\n`)).toBe(true);
    expect(txt).toContain(`Phone: ${site.phone.display}`);
    expect(txt.length).toBeGreaterThan(500);
  });
});

test.describe('heartbeat: every sitemap page', () => {
  test.setTimeout(180_000);

  test('answers 200 without a redirect', async ({ request }) => {
    const { pages } = await crawlSitemap(request);
    expect(pages.filter((p) => p.status !== 200).map((p) => `${p.path}: HTTP ${p.status}`)).toEqual([]);
  });

  test('has a self-referencing canonical on the public domain', async ({ request }) => {
    const { pages } = await crawlSitemap(request);
    const wrong = pages
      .filter((p) => p.status === 200 && canonicalOf(p.html) !== expectedCanonical(p.path))
      .map((p) => `${p.path}: canonical ${canonicalOf(p.html) ?? '(none)'}`);
    expect(wrong).toEqual([]);
  });

  test('is indexable: robots meta "index, follow" and no noindex header', async ({ request }) => {
    const { pages } = await crawlSitemap(request);
    const wrong = pages
      .filter((p) => p.status === 200)
      .filter((p) => !/<meta name="robots" content="index, follow"/.test(p.html) || /noindex/i.test(p.robotsHeader))
      .map((p) => `${p.path}: robots header '${p.robotsHeader}'`);
    expect(wrong).toEqual([]);
  });

  test('has JSON-LD that parses and declares a schema.org context', async ({ request }) => {
    const { pages } = await crawlSitemap(request);
    const problems: string[] = [];
    for (const p of pages.filter((x) => x.status === 200)) {
      const blocks = [...p.html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)];
      if (blocks.length === 0) problems.push(`${p.path}: no JSON-LD`);
      for (const m of blocks) {
        try {
          const j = JSON.parse(m[1].replace(/\\u003c/g, '<'));
          if (!JSON.stringify(j['@context'] ?? '').includes('schema.org')) problems.push(`${p.path}: JSON-LD lacks a schema.org @context`);
        } catch {
          problems.push(`${p.path}: JSON-LD does not parse`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  test('every tel: link dials the business number (or 999)', async ({ request }) => {
    const { pages } = await crawlSitemap(request);
    const wrong: string[] = [];
    for (const p of pages.filter((x) => x.status === 200)) {
      const tels = [...p.html.matchAll(/href="(tel:[^"]*)"/g)].map((m) => m[1]);
      for (const t of tels) if (t !== BUSINESS_TEL && t !== 'tel:999') wrong.push(`${p.path}: ${t}`);
    }
    expect(wrong).toEqual([]);
    const home = pages.find((p) => p.path === '/')!;
    expect(home.html).toContain(`href="${BUSINESS_TEL}"`);
  });

  test('every WhatsApp link opens a chat with the business number and a readable message', async ({ request }) => {
    const { pages } = await crawlSitemap(request);
    const wrong: string[] = [];
    let seen = 0;
    for (const p of pages.filter((x) => x.status === 200)) {
      for (const m of p.html.matchAll(/href="(https:\/\/(?:wa\.me|api\.whatsapp\.com)[^"]*)"/g)) {
        seen++;
        const href = m[1].replace(/&amp;/g, '&');
        let u: URL;
        try {
          u = new URL(href);
        } catch {
          wrong.push(`${p.path}: not a URL ${href}`);
          continue;
        }
        if (u.host !== 'wa.me' || u.pathname !== `/${site.whatsappWaMe}`) wrong.push(`${p.path}: ${u.host}${u.pathname}`);
        const text = u.searchParams.get('text');
        if (text !== null && (!text.trim() || /%[0-9A-F]{2}/i.test(text))) wrong.push(`${p.path}: text param is empty or double-encoded`);
      }
    }
    expect(wrong).toEqual([]);
    if (site.whatsappWaMe) expect(seen).toBeGreaterThan(0);
  });
});

test.describe('heartbeat: share image', () => {
  test('the home page og:image is a PNG image', async ({ request }) => {
    const html = await (await request.get('/')).text();
    const og = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
    expect(og, 'og:image meta').toBeTruthy();
    const r = await request.get(new URL(og!).pathname);
    expect(r.status()).toBe(200);
    expect(r.headers()['content-type']).toBe('image/png');
    const body = await r.body();
    expect(body.subarray(1, 4).toString('latin1')).toBe('PNG');
    expect(body.length).toBeGreaterThan(5_000);
  });
});

test.describe('heartbeat: tracking guard', () => {
  test('a malformed tracking id is a 404', async ({ request }) => {
    expect((await request.get('/track/abc', { maxRedirects: 0 })).status()).toBe(404);
  });

  test('an unsigned tracking link shows "expired", is private and never cached', async ({ request }) => {
    const r = await request.get('/track/heartbeat0000000000000', { maxRedirects: 0 });
    expect(r.status()).toBe(200);
    expect(r.headers()['x-robots-tag']).toContain('noindex');
    expect(r.headers()['cache-control']).toContain('no-store');
    expect(await r.text()).toContain('data-state="expired"');
  });

  test('the tracking API refuses an unsigned request', async ({ request }) => {
    const r = await request.get('/api/track/heartbeat0000000000000');
    expect(r.status()).toBe(403);
    expect(await r.json()).toMatchObject({ ok: false });
  });
});
