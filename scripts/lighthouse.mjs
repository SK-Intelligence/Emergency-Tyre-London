// Lighthouse mobile (plan §8.4): "/" and one area page (LH_PAGES overrides), 3 runs each (median), two throttle profiles:
//   default  = Lighthouse mobile default (Slow 4G, 4x CPU)
//   motog    = Moto G Power emulation (412x823 @1.75, 6x CPU)
// Needs a build made with NEXT_PUBLIC_SITE_URL=http://localhost:3000 so canonicals point at the page's own origin (npm run lighthouse does that).
// CI pull requests (cheaper): LH_PROFILES=default LH_SKIP_SEO=1 on the normal build, so no second
// build is needed; SEO can only score 100 with local-origin canonicals, which push-to-main runs in full.
// LH_ADVISORY_PROFILES=motog (comma list): those profiles still run and are written to summary.json, but a miss only emits a
// GitHub ::warning and does not fail the run. Used on main (owner-approved 2026-11-12); the default profile stays blocking.
// Writes .omc/artifacts/lighthouse/summary.json (+ one median LHR per page/profile). Exits non-zero on a missed threshold.
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

const PORT = 3000;
const BASE = `http://localhost:${PORT}`;
const OUT = '.omc/artifacts/lighthouse';
const DEFAULT_PAGES = [['home', '/'], ['area-croydon', '/mobile-tyre-fitting/croydon'], ['area-harrow', '/mobile-tyre-fitting/harrow']];
// LH_PAGES="name=/path,name=/path" (or bare "/path,/other") replaces the default page list.
const PAGES = process.env.LH_PAGES
  ? process.env.LH_PAGES.split(',').map((e) => e.trim()).filter(Boolean).map((e) => {
      const [name, path] = e.includes('=') ? [e.slice(0, e.indexOf('=')), e.slice(e.indexOf('=') + 1)] : [e === '/' ? 'home' : e.replace(/^\//, '').replace(/\//g, '-'), e];
      return [name, path];
    })
  : DEFAULT_PAGES;
const RUNS = Number(process.env.LH_RUNS ?? 3);
// Performance/best-practices at 90: shared CI runners vary run to run; the hard LCP ≤ 2500 ms check below still applies.
const THRESH = { performance: 90, seo: 100, accessibility: 95, 'best-practices': 90 };

const motog = {
  formFactor: 'mobile',
  screenEmulation: { mobile: true, width: 412, height: 823, deviceScaleFactor: 1.75, disabled: false },
  throttlingMethod: 'simulate',
  throttling: { rttMs: 150, throughputKbps: 1638.4, requestLatencyMs: 562.5, downloadThroughputKbps: 1474.56, uploadThroughputKbps: 675, cpuSlowdownMultiplier: 6 },
};
const ALL_PROFILES = { default: {}, motog };
const PROFILES = Object.fromEntries(
  (process.env.LH_PROFILES ?? 'default,motog').split(',').map((p) => {
    if (!(p in ALL_PROFILES)) throw new Error(`LH_PROFILES: unknown profile ${p}`);
    return [p, ALL_PROFILES[p]];
  }),
);
const ADVISORY = new Set((process.env.LH_ADVISORY_PROFILES ?? '').split(',').map((p) => p.trim()).filter(Boolean));
const SKIP_SEO = process.env.LH_SKIP_SEO === '1';
if (SKIP_SEO) delete THRESH.seo;
const CATEGORIES = ['performance', 'seo', 'accessibility', 'best-practices'].filter((c) => !(SKIP_SEO && c === 'seo'));

const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

mkdirSync(OUT, { recursive: true });
// Refuse to measure whatever happens to be on the port already (a stale server would serve an old build).
try { await fetch(BASE); console.error(`lighthouse: ${BASE} is already in use; stop that server first.`); process.exit(2); } catch {}
// Next's CLI run by this Node binary, both absolute paths (no PATH lookup, no npx).
// detached:true puts it and any child it starts in one process group, so stopServer kills them all.
const nextBin = require.resolve('next/dist/bin/next');
const server = spawn(process.execPath, [nextBin, 'start', '-p', String(PORT)], { env: { ...process.env, NODE_ENV: 'production' }, stdio: 'ignore', detached: true });
const stopServer = () => { try { process.kill(-server.pid, 'SIGTERM'); } catch {} };
process.on('exit', stopServer);

for (let i = 0; i < 60; i++) {
  try { if ((await fetch(BASE)).ok) break; } catch {}
  await new Promise((r) => setTimeout(r, 500));
}

// Explicit Linux profile dir: on WSL chrome-launcher otherwise rewrites it to a Windows-style path and leaves a stray folder in the repo.
const userDataDir = mkdtempSync(join(tmpdir(), 'lh-profile-'));
// userDataDir:false stops chrome-launcher's WSL path rewriting; the Linux path goes straight to Chrome.
// The Google tag itself loads (it is part of the page's cost), but no run may record a visit.
const chrome = await chromeLauncher.launch({ chromePath: chromium.executablePath(), userDataDir: false, chromeFlags: ['--headless=new', '--no-sandbox', '--disable-gpu', '--host-resolver-rules=MAP *.google-analytics.com ~NOTFOUND, MAP analytics.google.com ~NOTFOUND, MAP *.analytics.google.com ~NOTFOUND, MAP *.doubleclick.net ~NOTFOUND', `--user-data-dir=${userDataDir}`] });
const scriptBytes = (l) => {
  const scripts = l.audits['network-requests']?.details?.items?.filter((x) => x.resourceType === 'Script');
  if (!scripts) return { scriptBytes: null, googleTagBytes: null };
  const sum = (tag) => scripts.filter((x) => (new URL(x.url).hostname === 'www.googletagmanager.com') === tag).reduce((n, x) => n + (x.transferSize ?? 0), 0);
  return { scriptBytes: sum(false), googleTagBytes: sum(true) };
};
const summary = { generatedAt: new Date().toISOString(), runs: RUNS, profiles: Object.keys(PROFILES), seo: !SKIP_SEO, results: [] };
let failed = false;

try {
  for (const [pname, settings] of Object.entries(PROFILES)) {
    for (const [slug, path] of PAGES) {
      const runs = [];
      for (let i = 0; i < RUNS; i++) {
        const r = await lighthouse(`${BASE}${path}`, { port: chrome.port, output: 'json', logLevel: 'error', onlyCategories: CATEGORIES }, { extends: 'lighthouse:default', settings: { ...settings, formFactor: 'mobile' } });
        const l = r.lhr;
        runs.push({
          lhr: l,
          performance: Math.round(l.categories.performance.score * 100),
          seo: SKIP_SEO ? null : Math.round(l.categories.seo.score * 100),
          accessibility: Math.round(l.categories.accessibility.score * 100),
          'best-practices': Math.round(l.categories['best-practices'].score * 100),
          lcp: l.audits['largest-contentful-paint'].numericValue,
          cls: l.audits['cumulative-layout-shift'].numericValue,
          tbt: l.audits['total-blocking-time'].numericValue,
          fcp: l.audits['first-contentful-paint'].numericValue,
          // The budget is for the site's own scripts. Google's tag loads on every page while site.analytics.askConsent is
          // false: it is reported beside them, and its cost still counts in performance, LCP and TBT above.
          ...scriptBytes(l),
        });
      }
      const med = (k) => median(runs.map((r) => r[k]));
      const medianRun = [...runs].sort((a, b) => a.performance - b.performance)[Math.floor(runs.length / 2)];
      const row = {
        profile: pname, page: path,
        performance: med('performance'), seo: SKIP_SEO ? null : med('seo'), accessibility: med('accessibility'), 'best-practices': med('best-practices'),
        lcpMs: Math.round(med('lcp')), cls: Number(med('cls').toFixed(3)), tbtMs: Math.round(med('tbt')), fcpMs: Math.round(med('fcp')),
        scriptTransferBytes: medianRun.scriptBytes, googleTagBytes: medianRun.googleTagBytes,
        perRun: runs.map((r) => ({ performance: r.performance, seo: r.seo, accessibility: r.accessibility, 'best-practices': r['best-practices'], lcpMs: Math.round(r.lcp) })),
      };
      const misses = [];
      for (const [k, min] of Object.entries(THRESH)) if (row[k] < min) misses.push(`${k} ${row[k]} < ${min}`);
      if (row.lcpMs > 2500) misses.push(`LCP ${row.lcpMs} ms > 2500`);
      if (row.cls > 0.1) misses.push(`CLS ${row.cls} > 0.1`);
      if (row.scriptTransferBytes != null && row.scriptTransferBytes > 153 * 1000) misses.push(`script bytes ${row.scriptTransferBytes} > 153000`);
      // LCP element must stay the hero h1/lede: never the Updated date or an AnswerBlock. A missing selector only warns.
      // Lighthouse 13 moved the node into the lcp-breakdown-insight list; older versions had largest-contentful-paint-element.
      const a = medianRun.lhr.audits;
      row.lcpSelector =
        a['largest-contentful-paint-element']?.details?.items?.[0]?.items?.[0]?.node?.selector ??
        a['lcp-breakdown-insight']?.details?.items?.find((i) => i.type === 'node')?.selector ??
        null;
      if (!row.lcpSelector) console.log(`::warning title=Lighthouse ${pname}::${path} LCP element not reported; the LCP-element guard did not run`);
      else if (/(^|[\s>+~])time\b|\.updated-on\b|\.answer-block\b|#answer-heading\b|\[data-answer-block\b/.test(row.lcpSelector)) misses.push(`LCP element is ${row.lcpSelector}`);
      row.pass = misses.length === 0;
      row.misses = misses;
      row.advisory = ADVISORY.has(pname);
      if (!row.pass && !row.advisory) failed = true;
      if (!row.pass && row.advisory) console.log(`::warning title=Lighthouse ${pname} (advisory)::${path} ${misses.join('; ')} (perf ${row.performance}, a11y ${row.accessibility}, bp ${row['best-practices']}, seo ${row.seo ?? 'skipped'})`);
      summary.results.push(row);
      writeFileSync(`${OUT}/${pname}-${slug}.json`, JSON.stringify(medianRun.lhr));
      console.log(`${pname.padEnd(8)} ${path.padEnd(32)} perf ${row.performance} seo ${row.seo ?? 'skipped'} a11y ${row.accessibility} bp ${row['best-practices']} LCP ${row.lcpMs}ms (${row.lcpSelector}) CLS ${row.cls} own scripts ${row.scriptTransferBytes} google tag ${row.googleTagBytes} ${row.pass ? 'PASS' : (row.advisory ? 'ADVISORY MISS ' : 'FAIL ') + misses.join('; ')}`);
    }
  }
} finally {
  await chrome.kill();
  stopServer();
}
writeFileSync(`${OUT}/summary.json`, JSON.stringify(summary, null, 2));
process.exit(failed ? 1 : 0);
