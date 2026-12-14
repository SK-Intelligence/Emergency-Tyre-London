// Structured data in the built pages. Parses every JSON-LD block of the prerendered home, one area, one service,
// the three hubs, one M25 range, /contact and /about in .next/server/app and fails on: unparseable JSON, a business
// node that is not TireShop alone, a telephone that differs from lib/config.ts, an areaServed missing a GBP service
// area, any address/postcode/geo (service-area business; customers do not visit), any rating/review markup, a page
// without exactly one *Page node of its expected @type, a top-level Service not provided by #business or carrying
// offers, a malformed dateModified or one that differs from the visible Updated date, or a hub ItemList with fewer
// than 3 items or not equal to the hub's visible child links.
// Also: every content/answers.ts pageAnswers entry renders as exactly one AnswerBlock holding its question.
// Run after `next build`: npx tsx scripts/check-jsonld.ts (imports stay free of server-only modules).
import { existsSync, readFileSync } from 'node:fs';
import { pageAnswers } from '../content/answers';
import { site } from '../lib/config';
import { PAGE_TYPES } from '../lib/page-types';

const APP = '.next/server/app';
/** Built page -> the *Page @type it must carry (plan L2.1). */
const PAGE_TYPE: Record<string, string> = {
  'index.html': 'WebPage',
  'mobile-tyre-fitting/hillingdon.html': 'WebPage',
  'services/puncture-repair.html': 'WebPage',
  'services/van-tyres.html': 'WebPage',
  'contact.html': 'ContactPage',
  'mobile-tyre-fitting.html': 'CollectionPage',
  'services.html': 'CollectionPage',
  'emergency-tyre/m25.html': 'CollectionPage',
  'emergency-tyre/m25/j6-j10.html': 'WebPage',
  'about.html': 'AboutPage',
  'tyre-size-guide.html': 'WebPage',
};
const PAGES = Object.keys(PAGE_TYPE);
const FORBIDDEN_KEYS = new Set(['address', 'geo', 'postalCode', 'aggregateRating', 'review', 'reviews']);
const FORBIDDEN_TYPES = new Set(['PostalAddress', 'GeoCoordinates', 'AggregateRating', 'Review', 'EmergencyService', 'AutoRepair']);

const problems: string[] = [];
const gbpAreas = site.serviceAreas.filter((a) => a.gbp).map((a) => a.name);
if (gbpAreas.length !== 20) problems.push(`lib/config.ts serviceAreas has ${gbpAreas.length} GBP areas, expected 20`);

/** Every key and @type in a JSON-LD value, depth first. */
function walk(v: unknown, visit: (key: string, value: unknown) => void): void {
  if (Array.isArray(v)) v.forEach((x) => walk(x, visit));
  else if (v && typeof v === 'object')
    for (const [k, x] of Object.entries(v)) {
      visit(k, x);
      walk(x, visit);
    }
}

for (const page of PAGES) {
  const file = `${APP}/${page}`;
  if (!existsSync(file)) {
    problems.push(`${page}: not built (run npm run build first)`);
    continue;
  }
  const html = readFileSync(file, 'utf8');
  // Visible markup: scripts stripped (the RSC flight payload repeats every string and link).
  const visible = html.replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
  // Any attribute order or quoting: <script id=x type='application/ld+json' nonce=...>.
  const blocks = [...html.matchAll(/<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script\s*>/gi)].map((m) => m[1]);
  if (!blocks.length) problems.push(`${page}: no JSON-LD`);
  const nodes: Record<string, unknown>[] = [];
  for (const raw of blocks) {
    let data: unknown;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      problems.push(`${page}: JSON-LD does not parse (${(e as Error).message})`);
      continue;
    }
    walk(data, (key, value) => {
      if (FORBIDDEN_KEYS.has(key)) problems.push(`${page}: forbidden key "${key}"`);
      if (key === '@type')
        for (const t of [value].flat()) if (FORBIDDEN_TYPES.has(String(t))) problems.push(`${page}: forbidden @type ${String(t)}`);
    });
    const d = data as Record<string, unknown>;
    nodes.push(...(Array.isArray(d['@graph']) ? (d['@graph'] as Record<string, unknown>[]) : [d]));
  }
  const pages = nodes.filter((n) => PAGE_TYPES.has(String(n['@type'])));
  if (pages.length !== 1) problems.push(`${page}: ${pages.length} *Page nodes, expected 1`);
  else {
    const wp = pages[0];
    if (wp['@type'] !== PAGE_TYPE[page]) problems.push(`${page}: page @type ${String(wp['@type'])}, expected ${PAGE_TYPE[page]}`);
    if (wp.dateModified !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(String(wp.dateModified)))
      problems.push(`${page}: dateModified ${String(wp.dateModified)} is not YYYY-MM-DD`);
    // The visible "Updated" date (components/content/UpdatedOn.tsx) must be the same day as dateModified, or absent with it.
    const shown = [...visible.matchAll(/<p\b[^>]*\bclass\s*=\s*["'][^"']*\bupdated-on\b[^"']*["'][^>]*>[\s\S]*?<time\b[^>]*\bdatetime\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
    if (wp.dateModified !== undefined ? !(shown.length === 1 && shown[0] === wp.dateModified) : shown.length !== 0)
      problems.push(`${page}: visible Updated date ${JSON.stringify(shown)} differs from dateModified ${String(wp.dateModified)}`);
    if (wp['@type'] === 'CollectionPage') {
      const list = wp.mainEntity as { '@type'?: string; itemListElement?: { url?: string }[] } | undefined;
      if (list?.['@type'] !== 'ItemList' || (list.itemListElement?.length ?? 0) < 3)
        problems.push(`${page}: hub ItemList has ${list?.itemListElement?.length ?? 0} items, expected at least 3`);
      // The ItemList must be exactly the hub's visible child links (href under the hub's own path).
      const prefix = `/${page.replace(/\.html$/, '')}/`;
      const listed = new Set((list?.itemListElement ?? []).map((i) => new URL(String(i.url)).pathname));
      const linked = new Set(
        [...visible.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"'#?]+)[^"']*["']/gi)]
          .map((m) => (/^https?:/i.test(m[1]) ? new URL(m[1]).pathname : m[1]))
          .filter((h) => h.startsWith(prefix)),
      );
      const onlyListed = [...listed].filter((u) => !linked.has(u));
      const onlyLinked = [...linked].filter((u) => !listed.has(u));
      if (onlyListed.length || onlyLinked.length)
        problems.push(`${page}: ItemList and visible links differ (ItemList only: ${onlyListed.join(', ') || '-'}; links only: ${onlyLinked.join(', ') || '-'})`);
    }
  }
  // Top-level Service nodes only (the catalog's itemOffered entries are nested, not graph nodes).
  for (const svc of nodes.filter((n) => n['@type'] === 'Service')) {
    const provider = (svc.provider as { '@id'?: string } | undefined)?.['@id'];
    if (!provider?.endsWith('/#business')) problems.push(`${page}: Service ${String(svc['@id'])} provider is ${String(provider)}, expected #business`);
    if ('offers' in svc) problems.push(`${page}: Service ${String(svc['@id'])} has offers`);
  }
  const businesses = nodes.filter((n) => typeof n['@id'] === 'string' && n['@id'].endsWith('/#business'));
  if (businesses.length !== 1) {
    problems.push(`${page}: ${businesses.length} business nodes, expected 1`);
    continue;
  }
  const b = businesses[0];
  if (b['@type'] !== 'TireShop') problems.push(`${page}: business @type is ${JSON.stringify(b['@type'])}, expected "TireShop"`);
  if (b.telephone !== site.phone.e164) problems.push(`${page}: telephone ${String(b.telephone)} differs from config ${site.phone.e164}`);
  const cp = b.contactPoint as Record<string, unknown> | undefined;
  if (cp?.telephone !== site.phone.e164) problems.push(`${page}: contactPoint.telephone ${String(cp?.telephone)} differs from config`);
  const served = new Set(((b.areaServed as { name?: string }[] | undefined) ?? []).map((a) => a.name));
  const missing = gbpAreas.filter((name) => !served.has(name));
  if (missing.length) problems.push(`${page}: areaServed is missing ${missing.join(', ')}`);
  if (!problems.some((p) => p.startsWith(`${page}:`)))
    console.log(`ok  ${page}: TireShop, telephone ${site.phone.e164}, ${served.size} areaServed (all ${gbpAreas.length} GBP), ${PAGE_TYPE[page]}, no address/geo/rating`);
}

// AnswerBlock fallback (content/answers.ts): exactly one AnswerBlock element, holding the question, in the built page.
// Scripts are stripped first: the RSC flight payload (self.__next_f.push) repeats every visible string.
const decode = (s: string) =>
  s
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');
const answerKeys = Object.keys(pageAnswers);
for (const path of answerKeys) {
  const page = path === '/' ? 'index.html' : `${path.slice(1)}.html`;
  const file = `${APP}/${page}`;
  if (!existsSync(file)) {
    problems.push(`answers ${path}: ${page} not built`);
    continue;
  }
  const html = readFileSync(file, 'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '');
  const blocks = [...html.matchAll(/<section\b[^>]*\bdata-answer-block\b[^>]*>([\s\S]*?)<\/section\s*>/gi)];
  if (blocks.length !== 1) {
    problems.push(`answers ${path}: ${blocks.length} AnswerBlock elements in ${page}, expected 1`);
    continue;
  }
  const text = decode(blocks[0][1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ');
  const q = pageAnswers[path]!.q;
  if (!text.includes(q)) problems.push(`answers ${path}: AnswerBlock in ${page} does not contain "${q}"`);
  else console.log(`ok  answers ${path}: one AnswerBlock with its question`);
}

if (problems.length) {
  for (const p of problems) console.error(`FAIL ${p}`);
  process.exit(1);
}
console.log(`check-jsonld: ${PAGES.length} pages pass, ${answerKeys.length} pageAnswers entries checked`);
