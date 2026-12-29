// Owner-claim gating over the BUILT site (plan PR-A2a): every prerendered page in .next/server/app, its
// visible text and its extracted JSON-LD. Forbidden strings come from lib/claims.ts `firm` variants and
// markers of every unconfirmed claim; the wording each flag selects must render where it is used.
// Runs after `npm run build` (CI: e2e job). Without a fresh build it skips, unless
// CLAIMS_BUILT_REQUIRED=1, which turns a missing or stale build into a failure.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { areas } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { faqPage, pricesPage } from '@/content/pages';
import { services } from '@/content/services';
import { bankHolidayFaq, claim, CLAIMS, type ClaimKey, firmStrings, optionalClaim } from '@/lib/claims';
import { site } from '@/lib/config';

const APP = '.next/server/app';
const BUILD_ID = '.next/BUILD_ID';
const required = process.env.CLAIMS_BUILT_REQUIRED === '1';

function newestSource(dir: string): number {
  let newest = 0;
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    const stat = statSync(path);
    newest = Math.max(newest, stat.isDirectory() ? newestSource(path) : stat.mtimeMs);
  }
  return newest;
}

function buildState(): string | null {
  if (!existsSync(BUILD_ID) || !existsSync(APP)) return 'no build in .next';
  const built = statSync(BUILD_ID).mtimeMs;
  const source = Math.max(...['app', 'components', 'content', 'lib'].map(newestSource));
  return source > built ? 'the build in .next is older than the source' : null;
}

const skipReason = buildState();
if (skipReason && !required) {
  console.warn(`claims-built: skipped (${skipReason}). Run npm run build, then npx vitest run tests/claims-built.test.ts.`);
}

const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');

type Page = { path: string; text: string; jsonLd: string[]; raw: string };

function jsonLdStrings(node: unknown, out: string[]): void {
  if (typeof node === 'string') out.push(node);
  else if (Array.isArray(node)) for (const n of node) jsonLdStrings(n, out);
  else if (node && typeof node === 'object') for (const v of Object.values(node)) jsonLdStrings(v, out);
}

function loadPages(): Page[] {
  const pages: Page[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const path = join(dir, entry);
      if (statSync(path).isDirectory()) walk(path);
      else if (path.endsWith('.html')) {
        const html = readFileSync(path, 'utf8');
        const jsonLd: string[] = [];
        for (const m of html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)) {
          jsonLdStrings(JSON.parse(m[1]), jsonLd);
        }
        const visible = html
          .replace(/<script[\s\S]*?<\/script>/g, ' ')
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/<[^>]+>/g, ' ');
        const meta = [...html.matchAll(/<(?:meta|title)[^>]*?(?:content="([^"]*)"|>([^<]*))/g)].map((m) => m[1] ?? m[2] ?? '');
        const text = decode([visible, ...meta].join(' ')).replace(/\s+/g, ' ');
        pages.push({ path: '/' + relative(APP, path).replace(/\\/g, '/').replace(/\.html$/, ''), text, jsonLd, raw: decode(html) });
      }
    }
  };
  walk(APP);
  return pages;
}

describe.skipIf(skipReason !== null && !required)('built pages: owner-claim gating', () => {
  it('has a fresh build to check', () => {
    expect(skipReason, 'run npm run build first').toBeNull();
  });

  const pages = skipReason ? [] : loadPages();
  const page = (path: string) => {
    const p = pages.find((x) => x.path === path);
    if (!p) throw new Error(`no built page ${path}`);
    return p;
  };
  const flagOf = (key: ClaimKey) => site.claims[CLAIMS[key].flag];
  /** Visible text (with meta and title), or one of the page's JSON-LD strings. */
  const shows = (p: Page, s: string) => p.text.includes(s) || p.jsonLd.some((j) => j.includes(s));

  it('found the prerendered pages', () => {
    expect(pages.length).toBeGreaterThan(30);
  });

  it.each(Object.keys(CLAIMS) as ClaimKey[])('%s: no firm wording anywhere while unconfirmed', (key) => {
    if (flagOf(key)) return;
    const hits: string[] = [];
    for (const p of pages) {
      const haystack = `${p.raw}\n${p.jsonLd.join('\n')}`.toLowerCase();
      for (const f of firmStrings(key)) if (haystack.includes(f.toLowerCase())) hits.push(`${p.path}: "${f}"`);
    }
    expect(hits).toEqual([]);
  });

  it('never says "bank hol" while bank holidays are unconfirmed', () => {
    if (flagOf('bankHolidays')) return;
    expect(pages.filter((p) => /bank hol/i.test(p.raw)).map((p) => p.path)).toEqual([]);
  });

  // Where each variant renders. Expected text is whatever the flags select (firm or hedged).
  const where: ReadonlyArray<[ClaimKey, string, string[]]> = [
    ['dispatchMinutes', 'hero', ['/index']],
    ['dispatchMinutes', 'statTile', ['/index', '/prices', '/emergency-tyre/m25', '/mobile-tyre-fitting/slough']],
    ['dispatchMinutes', 'step', ['/index']],
    ['dispatchMinutes', 'homeFaq', ['/index']],
    ['dispatchMinutes', 'faq', ['/faq']],
    // District pages outside London (L4 pilots, surrounding towns) carry the town arrival time, not the dispatch sentence.
    ['dispatchMinutes', 'areaEta', areas.filter((a) => a.kind !== 'district').map((a) => `/mobile-tyre-fitting/${a.slug}`)],
    ['dispatchMinutes', 'm25Eta', m25Ranges.map((r) => `/emergency-tyre/m25/${r.slug}`)],
    ['dispatchMinutes', 'phrase', ['/emergency-tyre/m25/j1a-j5', '/mobile-tyre-fitting/barnet', '/services/24-7-emergency-tyre-fitting']],
    ['dispatchMinutes', 'aboutPhrase', ['/mobile-tyre-fitting/north-london', '/mobile-tyre-fitting/east-london']],
    ['londonArrival', 'statTile', ['/index', ...areas.filter((a) => !a.outsideLondon).map((a) => `/mobile-tyre-fitting/${a.slug}`)]],
    // Home shows four tiles and, with the London maximum confirmed, the fourth slot is taken before this one; /prices and /emergency-tyre/m25 have no London tile.
    ['bankHolidays', 'tile', ['/prices', '/emergency-tyre/m25']],
    ['bankHolidays', 'faqAnswer', ['/faq']],
    ['personAnswers247', 'phoneLine', ['/index', '/contact', '/faq']],
    ['personAnswers247', 'faqIntro', ['/faq']],
    ['personAnswers247', 'contactH1', ['/contact']],
    ['personAnswers247', 'contactDescriptionTail', ['/contact']],
    ['personAnswers247', 'contactIntroLead', ['/contact']],
    ['personAnswers247', 'serviceMetaTail', ['/services/24-7-emergency-tyre-fitting']],
    ['personAnswers247', 'serviceIntro', ['/services/24-7-emergency-tyre-fitting']],
    ['personAnswers247', 'serviceFaqQ', ['/services/24-7-emergency-tyre-fitting']],
    ['personAnswers247', 'serviceFaqA', ['/services/24-7-emergency-tyre-fitting']],
    ['personAnswers247', 'introAllDay', ['/mobile-tyre-fitting/east-london']],
    ['personAnswers247', 'introDayNight', ['/mobile-tyre-fitting/greenwich']],
    ['londonArrival', 'area', areas.filter((a) => !a.outsideLondon).map((a) => `/mobile-tyre-fitting/${a.slug}`)],
    ['townArrival', 'area', areas.filter((a) => a.outsideLondon).map((a) => `/mobile-tyre-fitting/${a.slug}`)],
    ['townArrival', 'statTile', areas.filter((a) => a.outsideLondon).map((a) => `/mobile-tyre-fitting/${a.slug}`)],
    ['londonArrival', 'home', ['/index']],
    ['londonArrival', 'faq', ['/faq']],
    ...m25Ranges.map((e): [ClaimKey, string, string[]] => [
      'etaRanges',
      e.slug,
      [`/emergency-tyre/m25/${e.slug}`],
    ]),
    ['motorwayPolicy', 'm25Policy', ['/safety', '/emergency-tyre/m25', '/emergency-tyre/m25/j6-j10', '/services/motorway-m25-callout']],
    ['motorwayPolicy', 'serviceIntroClause', ['/services/motorway-m25-callout']],
    ['motorwayPolicy', 'serviceFaqA', ['/services/motorway-m25-callout']],
    ['motorwayPolicy', 'otherMotorwaysTail', ['/services/motorway-m25-callout']],
    ['motorwayPolicy', 'faqPageAnswer', ['/faq']],
    ['teamMessage247', 'label', ['/index', '/services', '/contact']],
    ['teamMessage247', 'supportLine', ['/index', '/contact']],
  ];

  it('covers every variant that has wording to show (stepShort and the sent screen render at request time, not prerendered; tests/message-team-copy.test.ts covers the sent screen)', () => {
    const listed = new Set(where.map(([k, v]) => `${k}.${v}`));
    const missing = (Object.keys(CLAIMS) as ClaimKey[])
      .flatMap((k) => Object.keys(CLAIMS[k].variants).map((v) => `${k}.${v}`))
      .filter((kv) => !listed.has(kv) && !['dispatchMinutes.stepShort', 'bankHolidays.holidayFaqQ', 'bankHolidays.holidayFaqA', 'teamMessage247.sent'].includes(kv));
    expect(missing).toEqual([]);
  });

  it.each(where)('%s.%s renders the selected wording', (key, variant, paths) => {
    const expected = claim(key, variant);
    for (const path of paths) expect(shows(page(path), expected), `${path}: "${expected}"`).toBe(true);
  });

  it('FAQ answers on the FAQ, home and service pages appear in their FAQPage JSON-LD too', () => {
    for (const [path, s] of [
      ['/faq', claim('bankHolidays', 'faqAnswer')],
      ['/faq', claim('motorwayPolicy', 'faqPageAnswer')],
      ['/index', claim('dispatchMinutes', 'homeFaq')],
      ['/services/24-7-emergency-tyre-fitting', claim('personAnswers247', 'serviceFaqA')],
      ['/services/motorway-m25-callout', claim('motorwayPolicy', 'serviceFaqA')],
    ] as const) {
      const p = page(path);
      expect(p.jsonLd.some((j) => j.includes(s)), `${path} JSON-LD: "${s}"`).toBe(true);
      expect(p.text.includes(s), `${path} visible: "${s}"`).toBe(true);
    }
  });

  it('the Christmas Day and bank holidays FAQ renders only when confirmed', () => {
    const p = page('/services/24-7-emergency-tyre-fitting');
    const q = CLAIMS.bankHolidays.variants.holidayFaqQ.firm;
    const faq = bankHolidayFaq();
    expect(shows(p, q)).toBe(faq !== null);
    expect(optionalClaim('bankHolidays', 'holidayFaqQ')).toBe(faq?.q ?? null);
  });

  it('M25, motorway, safety and outside-London pages never show the London arrival tile or wording', () => {
    const paths = [
      '/emergency-tyre/m25',
      ...m25Ranges.map((r) => `/emergency-tyre/m25/${r.slug}`),
      '/services/motorway-m25-callout',
      '/safety',
      ...areas.filter((a) => a.outsideLondon).map((a) => `/mobile-tyre-fitting/${a.slug}`),
    ];
    for (const path of paths) {
      const haystack = `${page(path).raw}\n${page(path).jsonLd.join('\n')}`;
      for (const s of [...firmStrings('londonArrival'), 'max wait in London']) {
        expect(haystack.includes(s), `${path}: "${s}"`).toBe(false);
      }
    }
  });

  it('pages outside Greater London never show London arrival wording', () => {
    for (const a of areas.filter((x) => x.outsideLondon)) {
      const p = page(`/mobile-tyre-fitting/${a.slug}`);
      for (const s of firmStrings('londonArrival')) {
        expect(`${p.raw}\n${p.jsonLd.join('\n')}`.includes(s), `${a.slug}: "${s}"`).toBe(false);
      }
    }
  });

  it('direct answers render in the built page, with one h1 each', () => {
    const answered = [...services.filter((s) => s.answer).map((s) => ({ path: `/services/${s.slug}`, a: s.answer!.a })), { path: '/faq', a: faqPage.answer!.a }, { path: '/prices', a: pricesPage.answer!.a }];
    // No-op consistency guard, not coverage: it only checks the arithmetic against the source.
    // The real coverage is the per-page loop below, which asserts each answer renders.
    expect(answered).toHaveLength(services.filter((s) => s.answer).length + 2);
    for (const { path, a } of answered) {
      const p = page(path);
      // phone numbers render as links, which adds spaces in the tag-stripped text
      expect(p.text.replace(/\s+/g, ''), path).toContain(a.replace(/\s+/g, ''));
      expect(p.raw.match(/<h1[\s>]/g) ?? [], `${path} h1 count`).toHaveLength(1);
    }
    const dispatch = claim('dispatchMinutes', 'faq');
    expect(page('/faq').text).toContain(dispatch);
    expect(page('/services/24-7-emergency-tyre-fitting').text).toContain(dispatch);
  });

  it('the team message is confirmed (owner, 2026-12-09): the firm label and support line are live on the home page', () => {
    expect(flagOf('teamMessage247')).toBe(true);
    expect(page('/index').text).toContain('Message our 24/7 team');
    expect(page('/index').text).toContain('Fast reply, day or night. We ring you back.');
  });

  it('no built page offers the old "Request a callback" label', () => {
    expect(pages.filter((p) => /request a callback/i.test(p.text)).map((p) => p.path)).toEqual([]);
  });

  it('dispatch minutes is confirmed: the firm "within 10 minutes" wording is live', () => {
    expect(flagOf('dispatchMinutes')).toBe(true);
    expect(page('/index').text).toContain(`Driver dispatched within ${site.fitterEtaMin} minutes of your call.`);
  });
});
