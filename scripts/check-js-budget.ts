// Enforces the Lane-0 JS budget (.omc/artifacts/js-budget.md) from the build output on disk:
//   first-load JS for "/" <= 128 kB (gzip); island (QuickHelp) chunk <= 25 kB gzip.
// Run after `npm run build`:  npx tsx scripts/check-js-budget.ts
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const NEXT = '.next';
const FIRST_LOAD_BUDGET = 128 * 1000;
const ISLAND_BUDGET = 25 * 1000;
const gz = (p: string) => gzipSync(readFileSync(p)).length;

const html = readFileSync(join(NEXT, 'server/app/index.html'), 'utf8');
// Modern scripts only (noModule polyfills are not loaded by supporting browsers)
const tags = [...html.matchAll(/<script\b[^>]*\bsrc="(\/_next\/[^"]+\.js)"[^>]*>/g)].filter((m) => !/noModule/.test(m[0]));
const files = [...new Set(tags.map((m) => m[1].split('?')[0].replace(/^\/_next\//, '')))];
let total = 0;
const rows: string[] = [];
for (const f of files) {
  const p = join(NEXT, f);
  if (!existsSync(p)) continue;
  const n = gz(p);
  total += n;
  rows.push(`  ${String(n).padStart(7)} B  ${f}`);
}

// Island: the chunk(s) that contain the quick-help controller but are NOT in the first-load set.
const chunkDir = join(NEXT, 'static/chunks');
const all = readdirSync(chunkDir).filter((f) => f.endsWith('.js')).map((f) => `static/chunks/${f}`);
const island = all.filter((f) => !files.includes(f)).filter((f) => /qh-title|dialog\.qh|Dispatch is typing|callback_queue|etl\.callback\.v1/.test(readFileSync(join(NEXT, f), 'utf8')));
let islandTotal = 0;
const islandRows = island.map((f) => {
  const n = gz(join(NEXT, f));
  islandTotal += n;
  return `  ${String(n).padStart(7)} B  ${f}`;
});

console.log(`First-load JS for / (gzip, modern scripts): ${total} B (${(total / 1000).toFixed(1)} kB), budget ${FIRST_LOAD_BUDGET} B`);
console.log(rows.join('\n'));
console.log(`Island chunk(s) (gzip): ${islandTotal} B (${(islandTotal / 1000).toFixed(1)} kB), budget ${ISLAND_BUDGET} B`);
console.log(islandRows.join('\n') || '  (none found)');

const problems = [
  total > FIRST_LOAD_BUDGET && 'FAIL: first-load JS over budget',
  islandRows.length === 0 && 'FAIL: could not identify the island chunk',
  islandTotal > ISLAND_BUDGET && 'FAIL: island chunk over budget',
].filter((p): p is string => !!p);
for (const p of problems) console.error(p);
const fail = problems.length > 0;
if (!fail) console.log('JS budget: PASS');
process.exit(fail ? 1 : 0);
