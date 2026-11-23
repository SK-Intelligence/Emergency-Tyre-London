// Structured data in the built pages. Parses every JSON-LD block of the prerendered home, one area,
// one service page and /contact in .next/server/app and fails on: unparseable JSON, a business node that is not
// TireShop alone, a telephone that differs from lib/config.ts, an areaServed missing a GBP service area,
// any address/postcode/geo (service-area business; customers do not visit), or any rating/review markup.
// Run after `next build`: npx tsx scripts/check-jsonld.ts
import { existsSync, readFileSync } from 'node:fs';
import { site } from '../lib/config';

const APP = '.next/server/app';
const PAGES = ['index.html', 'mobile-tyre-fitting/hillingdon.html', 'services/puncture-repair.html', 'contact.html'];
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
    console.log(`ok  ${page}: TireShop, telephone ${site.phone.e164}, ${served.size} areaServed (all ${gbpAreas.length} GBP), no address/geo/rating`);
}

if (problems.length) {
  for (const p of problems) console.error(`FAIL ${p}`);
  process.exit(1);
}
console.log(`check-jsonld: ${PAGES.length} pages pass`);
