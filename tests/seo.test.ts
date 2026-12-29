import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { aboutEnabled } from '@/lib/registered-office';
import { areas } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { services } from '@/content/services';
import { AREA_CHIPS, FAR_TOWN_CHIPS, OTHER_AREA_CHIPS } from '@/components/home/homeData';
import { NAV_LINKS } from '@/components/layout/nav';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { allPages, areaPath, everyPageChangedOn, EXCLUDED_PREFIXES, m25Path, pageLastModified, servicePath } from '@/lib/routes';
import { checkedOn } from '@/content/factcheck';
import { buildMetadata, siteUrl, socialImage } from '@/lib/seo';

afterEach(() => vi.unstubAllEnvs());

const paths = new Set(allPages.map((p) => p.path));

/** Baseline floor: slugs that exist today must never vanish. New pages may be added freely, so counts are derived, not pinned. */
const BASELINE_AREA_SLUGS = [
  'central-london',
  'north-london',
  'south-london',
  'east-london',
  'west-london',
  'barnet',
  'enfield',
  'brent',
  'ealing',
  'hounslow',
  'croydon',
  'bromley',
  'greenwich',
  'newham',
  'kingston',
  'redbridge',
  'hillingdon',
  'harrow',
  'lambeth',
  'richmond',
  'hammersmith-fulham',
  'slough',
  'spelthorne',
  'sevenoaks',
  'epping-forest',
  'havering',
  'a406-north-circular',
];
const BASELINE_M25_SLUGS = [
  'j1a-j5',
  'j6-j10',
  'j11-j15',
  'j16-j21',
  'j22-j27',
  'j28-j31',
];
const BASELINE_SERVICE_SLUGS = [
  'puncture-repair',
  'tyre-blowout',
  'locking-wheel-nut-removal',
  'run-flat-tyres',
  'motorway-m25-callout',
  '24-7-emergency-tyre-fitting',
];

describe('page table', () => {
  it('covers every baseline area, M25 range and service, plus the static pages', () => {
    expect(areas.map((a) => a.slug)).toEqual(expect.arrayContaining(BASELINE_AREA_SLUGS));
    expect(m25Ranges.map((r) => r.slug)).toEqual(expect.arrayContaining(BASELINE_M25_SLUGS));
    expect(services.map((x) => x.slug)).toEqual(expect.arrayContaining(BASELINE_SERVICE_SLUGS));
    for (const p of ['/', '/mobile-tyre-fitting', '/emergency-tyre/m25', '/services', '/prices', '/faq', '/safety', '/contact', '/privacy', '/about']) {
      expect(paths.has(p), p).toBe(true);
    }
    // home + /mobile-tyre-fitting + areas + /emergency-tyre/m25 + ranges + /services + services + /prices,/faq,/safety + /tyre-size-guide + /find-my-tyre-size + /contact + /privacy + /about
    expect(allPages).toHaveLength(1 + 1 + areas.length + 1 + m25Ranges.length + 1 + services.length + 3 + 1 + 1 + 1 + 1 + (aboutEnabled() ? 1 : 0));
  });
  it('every page has a unique title and description, title <= 60, and a non-empty H1', () => {
    const titles = new Set<string>();
    const descs = new Set<string>();
    for (const p of allPages) {
      expect(p.title.length, `${p.path} title length`).toBeLessThanOrEqual(60);
      expect(p.description.length, `${p.path} description`).toBeGreaterThan(50);
      expect(p.description.length, `${p.path} description`).toBeLessThanOrEqual(200);
      expect(p.h1.trim(), `${p.path} h1`).not.toBe('');
      expect(titles.has(p.title), `dup title ${p.title}`).toBe(false);
      expect(descs.has(p.description), `dup description ${p.path}`).toBe(false);
      titles.add(p.title);
      descs.add(p.description);
    }
    // one H1 per page: every page renders exactly the H1 string from this table (via the page-type heroes / Hero)
    expect(new Set(allPages.map((p) => p.h1)).size).toBe(allPages.length);
  });
});

describe('lastmod discipline', () => {
  it('every updatedOn is a real date between checkedOn and today', () => {
    // Europe/London date, so the BST midnight edge cannot make a same-day edit look future-dated.
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London' }).format(new Date());
    for (const p of allPages) {
      if (p.updatedOn === undefined) continue;
      expect(p.updatedOn, `${p.path} updatedOn format`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(p.updatedOn).toISOString().slice(0, 10), `${p.path} is not a real date`).toBe(p.updatedOn);
      expect(p.updatedOn >= checkedOn, `${p.path} updatedOn ${p.updatedOn} is before checkedOn ${checkedOn}`).toBe(true);
      expect(p.updatedOn <= today, `${p.path} updatedOn ${p.updatedOn} is in the future`).toBe(true);
    }
  });
  it('serves exactly one IndexNow key file at the site root, named after its content', () => {
    const keys = readdirSync('public').filter((f) => /^[0-9a-f]{32}\.txt$/.test(f));
    expect(keys).toHaveLength(1);
    expect(readFileSync(`public/${keys[0]}`, 'utf8')).toBe(keys[0].replace('.txt', ''));
  });
});

describe('metadata', () => {
  it('canonical is the page path, absolute once resolved against metadataBase, with an absolute title', () => {
    for (const p of allPages) {
      const m = buildMetadata(p);
      expect(m.alternates?.canonical).toBe(p.path);
      expect(String(m.alternates?.canonical).startsWith('/')).toBe(true);
      expect(new URL(String(m.alternates?.canonical), siteUrl()).href.startsWith('https://')).toBe(true);
      expect(m.title).toEqual({ absolute: p.title });
      expect(m.openGraph?.images).toEqual([socialImage]);
      expect(m.twitter?.images).toEqual([socialImage]);
    }
  });
  it('live by default: index,follow robots meta', () => {
    vi.stubEnv('VERCEL_ENV', '');
    expect(buildMetadata(allPages[1]).robots).toEqual({ index: true, follow: true });
  });
  it('previews stay noindex even though the site is live', () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    expect(buildMetadata(allPages[1]).robots).toEqual({ index: false, follow: false });
  });
  it('pages flagged noindex stay noindex when live', () => {
    vi.stubEnv('VERCEL_ENV', '');
    expect(buildMetadata({ ...allPages[1], noindex: true }).robots).toEqual({ index: false, follow: false });
  });
});

describe('sitemap', () => {
  const entries = sitemap();
  it('lists every page once, absolute, with a real lastModified', () => {
    expect(entries).toHaveLength(allPages.length);
    expect(new Set(entries.map((e) => e.url)).size).toBe(entries.length);
    for (const e of entries) {
      expect(e.url.startsWith('http')).toBe(true);
      expect(e.lastModified).toBeInstanceOf(Date);
      expect(Number.isNaN((e.lastModified as Date).getTime())).toBe(false);
    }
  });
  it('lastModified is per page: updatedOn when set, else checkedOn, never before the last change to every page', () => {
    expect(pageLastModified({ updatedOn: '2026-12-01' }).toISOString()).toBe('2026-12-01T00:00:00.000Z');
    expect(pageLastModified({}).toISOString()).toBe(new Date(checkedOn > everyPageChangedOn ? checkedOn : everyPageChangedOn).toISOString());
    expect(pageLastModified({ updatedOn: '2026-11-16' }).toISOString()).toBe('2026-11-20T00:00:00.000Z');
    for (const e of entries) expect((e.lastModified as Date).getTime(), e.url).toBeGreaterThanOrEqual(new Date(everyPageChangedOn).getTime());
    entries.forEach((e, i) => expect((e.lastModified as Date).getTime(), e.url).toBe(pageLastModified(allPages[i]).getTime()));
    for (const p of allPages) if (p.updatedOn !== undefined) expect(p.updatedOn, p.path).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
  it('excludes call-me-back, /q/, previews and api', () => {
    for (const e of entries) {
      const path = new URL(e.url).pathname;
      for (const x of EXCLUDED_PREFIXES) expect(path.startsWith(x), `${path} vs ${x}`).toBe(false);
    }
  });
});

describe('robots', () => {
  it('disallows everything while not indexable (preview deployments)', () => {
    vi.stubEnv('VERCEL_ENV', 'preview');
    const r = robots();
    expect(r.rules).toEqual({ userAgent: '*', disallow: '/' });
    expect(r.sitemap).toBeUndefined();
  });
  it('when indexable: allows /, disallows /api/ + /__preview only, points at the sitemap', () => {
    vi.stubEnv('VERCEL_ENV', '');
    vi.stubEnv('NEXT_PUBLIC_SITE_LIVE', '1');
    const r = robots();
    type Rule = { allow: string; disallow: string[] };
    const rule = (r.rules as Rule[])[0];
    expect((r.rules as Rule[]).every((g) => ['/__preview', '/api/'].every((d) => g.disallow.includes(d)))).toBe(true);
    expect(rule.allow).toBe('/');
    expect([...rule.disallow].sort()).toEqual(['/__preview', '/api/']);
    // crawlable so their noindex (meta + X-Robots-Tag) can actually be read
    for (const d of ['/q/', '/call-me-back']) expect(rule.disallow).not.toContain(d);
    expect(r.sitemap).toBe(`${siteUrl()}/sitemap.xml`);
  });

  it('/call-me-back* and /q/* always send X-Robots-Tag: noindex (even when indexable)', async () => {
    vi.stubEnv('VERCEL_ENV', '');
    vi.stubEnv('NEXT_PUBLIC_SITE_LIVE', '1');
    vi.resetModules();
    const cfg = (await import('@/next.config')).default;
    const rules = await cfg.headers!();
    const noindexFor = (src: string) =>
      rules.some((r) => r.source === src && r.headers.some((h) => h.key === 'X-Robots-Tag' && /noindex/.test(h.value)));
    expect(noindexFor('/call-me-back/:path*')).toBe(true);
    expect(noindexFor('/q/:path*')).toBe(true);
    // the global rule drops X-Robots-Tag once indexable, so these explicit rules are what keep it
    const global = rules.find((r) => r.source === '/:path*')!;
    expect(global.headers.some((h) => h.key === 'X-Robots-Tag')).toBe(false);
  });
});

describe('internal links resolve to generated routes', () => {
  const ok = (href: string) => paths.has(href) || href === '/call-me-back';
  it('content slug references', () => {
    for (const a of areas) {
      if (a.hubSlug) expect(paths.has(areaPath(a.hubSlug)), `${a.slug} hub`).toBe(true);
      for (const s of a.neighbourSlugs) expect(paths.has(areaPath(s)), `${a.slug} -> ${s}`).toBe(true);
      for (const s of a.m25RangeSlugs ?? []) expect(paths.has(m25Path(s)), `${a.slug} -> m25 ${s}`).toBe(true);
      for (const s of a.serviceSlugs) expect(paths.has(servicePath(s)), `${a.slug} -> service ${s}`).toBe(true);
    }
    for (const r of m25Ranges) for (const s of r.nearbyAreaSlugs) expect(paths.has(areaPath(s)), `${r.slug} -> ${s}`).toBe(true);
    for (const sv of services) for (const s of sv.relatedAreaSlugs) expect(paths.has(areaPath(s)), `${sv.slug} -> ${s}`).toBe(true);
  });
  it('the homepage keeps the far towns out of its London areas list', () => {
    const far = areas.filter((a) => a.county).map((a) => areaPath(a.slug));
    expect(FAR_TOWN_CHIPS.map((c) => c.href)).toEqual(far);
    expect(OTHER_AREA_CHIPS.filter((c) => far.includes(c.href))).toEqual([]);
  });
  it('homepage chips, header nav and footer links', () => {
    for (const c of AREA_CHIPS) expect(ok(c.href), c.href).toBe(true);
    for (const l of NAV_LINKS) expect(ok(l.href), l.href).toBe(true);
    const footer = readFileSync('components/layout/Footer.tsx', 'utf8');
    const hrefs = [...footer.matchAll(/href: '(\/[^']*)'/g)].map((m) => m[1]);
    expect(hrefs.length).toBeGreaterThan(0);
    for (const h of hrefs) expect(ok(h), h).toBe(true);
  });
  it('the 4 homepage FAQs come from content/pages.ts', async () => {
    const { HOME_FAQS } = await import('@/components/home/homeData');
    const { homeFaqs } = await import('@/content/pages');
    expect(HOME_FAQS).toBe(homeFaqs);
  });
});
