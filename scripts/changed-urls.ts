// Prints the production URLs whose content changed between two commits, one per line (for IndexNow,
// .github/workflows/deploy.yml). A URL counts as changed when it is new, when its `updatedOn`
// differs, when it was removed, when its page.tsx changed, or when a site-wide file (components, layout,
// css, shared lib) changed, which submits every URL. Usage: tsx scripts/changed-urls.ts <prevSha> <newSha>
// Origin: CHANGED_URLS_ORIGIN, default https://emergencytyrelondon.co.uk.
// `--dump` prints the page table (path -> updatedOn) of the checkout it runs in.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkedOn } from '../content/factcheck';
import { allPages } from '../lib/routes';

export type Table = Record<string, string>;

/** Same fallback as pageLastModified in lib/routes.ts. */
export const tableOf = (pages: ReadonlyArray<{ path: string; updatedOn?: string }>): Table =>
  Object.fromEntries(pages.map((p) => [p.path, p.updatedOn ?? checkedOn]));

const dump = (): Table => tableOf(allPages);

/** app/mobile-tyre-fitting/[slug]/page.tsx -> /mobile-tyre-fitting/[slug]; app/page.tsx -> /. Only page.tsx itself. */
export const routeOf = (file: string): string | null => {
  const m = /^app\/((?:[^/]+\/)*)page\.tsx$/.exec(file);
  return m ? `/${m[1].replace(/\/$/, '')}` : null;
};

/** Does a page file's route (with [slug] / [...slug] segments) render this path? */
export const matches = (route: string, path: string): boolean => {
  if (!route.includes('[')) return route === path;
  const re = route
    .split(/(\[\.\.\.[^\]]+\]|\[[^\]]+\])/)
    .map((part) => (part.startsWith('[...') ? '.+' : part.startsWith('[') ? '[^/]+' : part.replace(/[.*+?^${}()|\\]/g, '\\$&')))
    .join('');
  return new RegExp(`^${re}$`).test(path);
};

/** Files that render on every page: a change there changes every URL. */
const SITE_WIDE = [
  /^components\//,
  /^app\/layout\.tsx$/,
  /^app\/.*\.css$/,
  /^app\/fonts\//,
  /^lib\/(config|claims|jsonld|seo|phone|ordinal)\.ts$/,
];
export const isSiteWide = (files: readonly string[]): boolean => files.some((f) => SITE_WIDE.some((re) => re.test(f)));

/** Paths to submit: new, removed, updatedOn changed, rendered by a changed page.tsx, or everything on a site-wide change. */
export function changedPaths(before: Table, after: Table, files: readonly string[]): string[] {
  const all = [...new Set([...Object.keys(after), ...Object.keys(before)])];
  if (isSiteWide(files)) return all;
  const pageRoutes = files.map(routeOf).filter((r): r is string => r !== null);
  return all.filter(
    (path) => !(path in before) || !(path in after) || before[path] !== after[path] || pageRoutes.some((r) => matches(r, path)),
  );
}

/** The page table of `sha`, read by running this script's --dump mode inside an export of that commit. */
function tableAt(sha: string): Table {
  const dir = mkdtempSync(join(tmpdir(), 'changed-urls-'));
  try {
    const tar = execFileSync('git', ['archive', sha], { maxBuffer: 256 * 1024 * 1024 }); // NOSONAR(javascript:S4036) CI tool, trusted PATH
    execFileSync('tar', ['-x', '-C', dir], { input: tar }); // NOSONAR(javascript:S4036) CI tool, trusted PATH
    symlinkSync(join(process.cwd(), 'node_modules'), join(dir, 'node_modules'));
    copyFileSync(join(process.cwd(), 'scripts/changed-urls.ts'), join(dir, 'scripts/changed-urls.ts'));
    const out = execFileSync(join(process.cwd(), 'node_modules/.bin/tsx'), ['scripts/changed-urls.ts', '--dump'], {
      cwd: dir,
      encoding: 'utf8',
      // lib/routes reaches lib/registered-office, which imports 'server-only'; that package only
      // resolves to its no-op build under the react-server condition (as inside Next's server).
      env: { ...process.env, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --conditions=react-server`.trim() },
    });
    return JSON.parse(out) as Table;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const isMain = process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (!isMain) {
  // imported by tests
} else if (process.argv[2] === '--dump') {
  console.log(JSON.stringify(dump()));
} else {
  const [prev, next] = process.argv.slice(2);
  if (!prev || !next) {
    console.error('usage: tsx scripts/changed-urls.ts <prevSha> <newSha>');
    process.exit(2);
  }
  const origin = (process.env.CHANGED_URLS_ORIGIN ?? 'https://emergencytyrelondon.co.uk').replace(/\/$/, '');
  const before = tableAt(prev);
  const after = tableAt(next);
  const files = execFileSync('git', ['diff', '--name-only', `${prev}..${next}`], { encoding: 'utf8' }).split('\n').filter(Boolean); // NOSONAR(javascript:S4036) CI tool, trusted PATH
  const changed = changedPaths(before, after, files);
  for (const path of changed) console.log(path === '/' ? `${origin}/` : `${origin}${path}`);
}
