// Report only (GEO round 2, L4.3; not wired into CI): how unique each area and M25 range page is.
// Text per page: intro + FAQs + safety tip + roads + landmarks (M25 ranges have no landmarks).
// Prints: the 10 least-unique pairs (trigram Jaccard and 5-word shingle Jaccard), each page's maximum similarity
// to any other page, each page's shared-template vs unique 5-word-shingle ratio (most templated first), and the
// area/M25 pages with no link from the built home page (.next/server/app/index.html; run `npm run build` first).
// Usage: npx tsx scripts/area-uniqueness-report.ts
import { existsSync, readFileSync } from 'node:fs';
import { areas } from '../content/areas';
import { m25Ranges } from '../content/m25';
import { areaPath, m25Path } from '../lib/routes';

const words = (text: string) =>
  text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean);
const grams = (text: string, n: number) => {
  const w = words(text);
  const out = new Set<string>();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(' '));
  return out;
};
const jaccard = (a: Set<string>, b: Set<string>) => {
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter || 1);
};

const pages = [
  ...areas.map((a) => ({ id: a.slug, path: areaPath(a.slug), text: [a.intro, ...a.faqs.flatMap((f) => [f.q, f.a]), a.safetyTip, ...a.roads, ...a.landmarks].join(' ') })),
  ...m25Ranges.map((r) => ({ id: `m25:${r.slug}`, path: m25Path(r.slug), text: [r.intro, ...r.faqs.flatMap((f) => [f.q, f.a]), r.safetyTip, ...r.roads].join(' ') })),
].map((p) => ({ ...p, tri: grams(p.text, 3), sh5: grams(p.text, 5) }));

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

// Pairwise scores.
const pairs: { a: string; b: string; tri: number; sh5: number }[] = [];
for (let i = 0; i < pages.length; i++)
  for (let j = i + 1; j < pages.length; j++)
    pairs.push({ a: pages[i].id, b: pages[j].id, tri: jaccard(pages[i].tri, pages[j].tri), sh5: jaccard(pages[i].sh5, pages[j].sh5) });

console.log(`## Area uniqueness report (${areas.length} areas + ${m25Ranges.length} M25 ranges)\n`);
console.log('### 10 least-unique pairs (highest trigram Jaccard)\n');
console.log('| Pair | Trigram Jaccard | 5-shingle Jaccard |\n|---|---|---|');
for (const p of [...pairs].sort((x, y) => y.tri - x.tri).slice(0, 10)) console.log(`| ${p.a} ~ ${p.b} | ${p.tri.toFixed(3)} | ${p.sh5.toFixed(3)} |`);

// Per-page: max similarity, and shingle share used on >= half of the other pages (template) vs on no other page (unique).
const counts = new Map<string, number>();
for (const p of pages) for (const s of p.sh5) counts.set(s, (counts.get(s) ?? 0) + 1);
const half = (pages.length - 1) / 2;
const rows = pages.map((p) => {
  const mine = pairs.filter((x) => x.a === p.id || x.b === p.id);
  const top = mine.reduce((m, x) => (x.tri > m.tri ? x : m), mine[0]);
  let template = 0;
  let unique = 0;
  for (const s of p.sh5) {
    const others = counts.get(s)! - 1;
    if (others >= half) template++;
    else if (others === 0) unique++;
  }
  return { id: p.id, max: top.tri, maxWith: top.a === p.id ? top.b : top.a, template: template / p.sh5.size, unique: unique / p.sh5.size, n: p.sh5.size };
});
console.log('\n### Per page, most templated first\n');
console.log('Template = share of the page\'s 5-word shingles that also appear on at least half of the other pages; unique = share on no other page.\n');
console.log('| Page | 5-shingles | Template | Unique | Max trigram Jaccard (with) |\n|---|---|---|---|---|');
for (const r of rows.sort((x, y) => y.template - x.template || x.unique - y.unique))
  console.log(`| ${r.id} | ${r.n} | ${pct(r.template)} | ${pct(r.unique)} | ${r.max.toFixed(3)} (${r.maxWith}) |`);

// Home -> area/M25 link coverage, from the built home page.
const home = '.next/server/app/index.html';
console.log('\n### Home page link coverage\n');
if (!existsSync(home)) {
  console.log(`${home} not found: run \`npm run build\` first.`);
} else {
  const hrefs = new Set([...readFileSync(home, 'utf8').matchAll(/href="([^"#?]+)/g)].map((m) => m[1].replace(/^https?:\/\/[^/]+/, '')));
  const missing = pages.filter((p) => !hrefs.has(p.path)).map((p) => p.path);
  console.log(missing.length ? `Not linked from home (${missing.length}): ${missing.join(', ')}` : `Every one of the ${pages.length} area and M25 pages is linked from home.`);
}
