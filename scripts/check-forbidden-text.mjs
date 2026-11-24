// Forbidden-text guard. Fails the Quality gate when tracked source (or, with --built, the built
// pages) contains text that must never ship:
//   - TODO / FIXME left in customer-facing code (app, components, lib, content)
//   - aggregateRating in lib/ or content/ (no rating schema until real, verifiable reviews exist)
//   - the Ofcom fictional placeholder number outside lib/config.ts (tests and e2e may assert on it)
//   - AI tool attribution lines (commit-trailer or "generated with" footers) anywhere
//   - (--built) the registered office anywhere public: every .next/static file, and every built page's HTML/RSC/route body
//     except /about (the legal disclosure). lib/registered-office.ts is server-only; this proves it stays so.
// Usage: node scripts/check-forbidden-text.mjs            all git-tracked files
//        node scripts/check-forbidden-text.mjs --built    .next/server/app and .next/static
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const SELF = 'scripts/check-forbidden-text.mjs';
const under = (...dirs) => (file) => dirs.some((d) => file.startsWith(`${d}/`));
const everywhere = () => true;
const testCode = under('tests', 'e2e');

const AI_TOOL = ['Clau', 'de'].join(''); // split so this file never matches its own rule
const RULES = [
  { name: 'TODO/FIXME in shipped code', pattern: /\b(?:TODO|FIXME)\b/, applies: under('app', 'components', 'lib', 'content') },
  { name: 'aggregateRating (no rating schema)', pattern: /aggregateRating|["'`]AggregateRating["'`]/, applies: under('lib', 'content'), built: true },
  {
    name: 'fictional placeholder number outside lib/config.ts',
    pattern: /7946[\s-]?0\d{3}|2079460\d{3}/,
    applies: (file) => file !== 'lib/config.ts' && !testCode(file),
  },
  {
    name: 'AI attribution line',
    pattern: new RegExp(`Co-Authored-By:\\s*${AI_TOOL}|Generated with \\[?${AI_TOOL}`, 'i'),
    applies: everywhere,
    built: true,
  },
  {
    name: 'registered office outside /about',
    pattern: /TW3\s*2JF|Wills Crescent/i,
    applies: () => false,
    built: (file) =>
      file.startsWith('.next/static/') ||
      (/\.(?:html|rsc|body)$/.test(file) && !/^\.next\/server\/app\/about(?:\.|\/)/.test(file)),
  },
];
const TEXT = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.css', '.html', '.json', '.md', '.txt', '.xml', '.svg', '.rsc', '.body', '.yml', '.yaml', '.sh', '.toml', '.properties', '']);

const built = process.argv.includes('--built');
const files = [];
if (built) {
  const walk = (path) => {
    const stat = statSync(path, { throwIfNoEntry: false });
    if (!stat) return;
    if (stat.isDirectory()) for (const entry of readdirSync(path)) walk(join(path, entry));
    else files.push(relative(process.cwd(), path));
  };
  for (const root of ['.next/server/app', '.next/static']) walk(root);
  if (!files.length) {
    console.error('No build output in .next: run npm run build first.');
    process.exit(2);
  }
} else {
  // A developer and CI tool listing this repository's own files: git comes from the user's PATH by
  // design (its location differs per machine), with fixed arguments and no shell.
  files.push(...execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' }).split('\0').filter(Boolean)); // NOSONAR(javascript:S4036) local tool, trusted PATH
}

const failures = [];
for (const file of files) {
  if (file === SELF || !TEXT.has(extname(file))) continue;
  const rules = RULES.filter((r) => (built ? (typeof r.built === 'function' ? r.built(file) : r.built) : r.applies(file)));
  if (!rules.length) continue;
  const stat = statSync(file, { throwIfNoEntry: false });
  if (!stat?.isFile() || stat.size > 5_000_000) continue;
  readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
    for (const rule of rules) if (rule.pattern.test(line)) failures.push(`${file}:${index + 1}  ${rule.name}`);
  });
}
if (failures.length) {
  console.error(`Forbidden text found (${failures.length}):\n${failures.join('\n')}`);
  process.exit(1);
}
console.log(`Forbidden-text guard: clean (${built ? 'built pages' : `${files.length} tracked files`}).`);
