import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import robots from '@/app/robots';
import { GET } from '@/app/llms.txt/route';
import { claim } from '@/lib/claims';
import { AI_CRAWLERS } from '@/lib/crawlers';
import { site } from '@/lib/config';
import { allPages, ROBOTS_DISALLOW } from '@/lib/routes';
import { siteUrl } from '@/lib/seo';

afterEach(() => vi.unstubAllEnvs());

const live = () => {
  vi.stubEnv('VERCEL_ENV', '');
  vi.stubEnv('NEXT_PUBLIC_SITE_LIVE', '1');
};
const preview = () => vi.stubEnv('VERCEL_ENV', 'preview');

type Group = { userAgent: string | string[]; allow?: string; disallow?: string | string[] };
const OFFICE = /TW3\s*2JF|Wills Crescent/i;

describe('robots.txt AI crawler groups', () => {
  it('names every AI crawler in exactly one group that allows / and keeps every disallow', () => {
    live();
    const groups = robots().rules as Group[];
    expect(groups[0].userAgent).toBe('*');
    for (const ua of Object.values(AI_CRAWLERS).flat()) {
      const hits = groups.filter((g) => [g.userAgent].flat().includes(ua));
      expect(hits, ua).toHaveLength(1);
      expect(hits[0].allow, ua).toBe('/');
    }
    for (const g of groups) expect([g.disallow].flat(), String(g.userAgent)).toEqual([...ROBOTS_DISALLOW]);
  });
  it('preview builds return a single disallow-all rule', () => {
    preview();
    expect(robots().rules).toEqual({ userAgent: '*', disallow: '/' });
  });
});

describe('/llms.txt', () => {
  it('serves text/plain listing every page exactly once, the configured phone and no registered office', async () => {
    live();
    const res = GET();
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8');
    const text = await res.text();
    const url = siteUrl();
    for (const p of allPages) {
      const abs = p.path === '/' ? url : `${url}${p.path}`;
      expect(text.split(`](${abs})`).length - 1, p.path).toBe(1);
    }
    expect([...text.matchAll(/^- \[/gm)]).toHaveLength(allPages.length);
    expect(text.match(/^- \[[^\]]*\]\(([^)]+)\)/m)?.[1], 'home is listed first').toBe(url);
    expect(text).toContain(`Phone: ${site.phone.display}`);
    expect(text).toContain('Motorway cover: M25; M4 around Heathrow, Hounslow and Slough');
    expect(text).toContain('/services/m4-emergency-tyre-fitting');
    expect(text).toMatch(/^## Areas$/m);
    expect(text).toMatch(/^## M25$/m);
    expect(text).toMatch(/^## Services$/m);
    expect(text).toMatch(/^## Info$/m);
    expect(text).not.toMatch(OFFICE);
    // the only price is the configured "tyres from" figure
    for (const m of text.matchAll(/£\s?(\d+)/g)) expect(Number(m[1])).toBe(site.trust.tyresFromGbp);
  });
  it('has one ## Facts block of "Label: text" lines built from claim(), site and content data only', async () => {
    live();
    const text = await GET().text();
    expect(text.match(/^## Facts$/gm)).toHaveLength(1);
    const block = text.split(/^## Facts$/m)[1].split(/^## /m)[0];
    const lines = block.split('\n').filter((l) => l.trim());
    expect(lines.length).toBeGreaterThanOrEqual(5);
    for (const l of lines) {
      expect(l, 'no page-link prefix in Facts').not.toMatch(/^- \[/);
      expect(l, 'Label: text').toMatch(/^[A-Z][A-Za-z0-9 ]+: \S/);
    }
    // the claim() wording is quoted verbatim, so firm/hedged switches with the owner flags
    for (const c of [claim('dispatchMinutes', 'areaEta'), claim('londonArrival', 'faq')])
      expect(block).toContain(c);
    expect(text, 'motorway policy stays out of llms.txt Facts').not.toContain(claim('motorwayPolicy', 'm25Policy'));
    expect(block).not.toMatch(/M25 safety:/);
    if (site.stats.tyresFitted) expect(block).toContain(`Tyres fitted: ${site.stats.tyresFitted.toLocaleString('en-GB')}+`);
    if (site.stats.yearsTrading) expect(block).toContain(`Years trading: ${site.stats.yearsTrading}`);
    for (const p of site.trust.payments) expect(block).toContain(p);
    expect(block).toContain(`Google profile: ${site.gbp!.profileUrl}`);
    expect(block).not.toMatch(/£/);
    expect(block).not.toMatch(/TW3\s*2JF|Wills Crescent|hanworth/i);
    // still exactly one "- [" line per page
    expect([...text.matchAll(/^- \[/gm)]).toHaveLength(allPages.length);
  });
  it('returns 404 while not indexable (preview deployments)', () => {
    preview();
    expect(GET().status).toBe(404);
  });
});

describe('check-forbidden-text --built scans route .body output', () => {
  const script = resolve(__dirname, '../scripts/check-forbidden-text.mjs');
  let tmp = '';
  afterEach(() => {
    if (tmp) rmSync(tmp, { recursive: true, force: true });
    tmp = '';
  });
  const run = (files: Record<string, string>) => {
    tmp = mkdtempSync(join(tmpdir(), 'forbidden-'));
    for (const [rel, text] of Object.entries(files)) {
      const abs = join(tmp, rel);
      mkdirSync(dirname(abs), { recursive: true });
      writeFileSync(abs, text);
    }
    return spawnSync(process.execPath, [script, '--built'], { cwd: tmp, encoding: 'utf8' }).status;
  };
  const planted = ['Wills', 'Crescent'].join(' ');

  it('fails when the registered office is planted in llms.txt.body', () => {
    expect(run({ '.next/server/app/llms.txt.body': `# Site\nAddress: 1 ${planted}\n` })).toBe(1);
  });
  const clean = { '.next/server/app/llms.txt.body': '# Site\n- Phone: 0\n' };
  it('passes on clean route output', () => {
    expect(run(clean)).toBe(0);
  });
  it('catches the address split across a line break', () => {
    expect(run({ '.next/server/app/llms.txt.body': '# Site\nAddress: 1 Wills\nCrescent\n' })).toBe(1);
  });
  it('scans the pages-router 404/500 HTML', () => {
    expect(run({ ...clean, '.next/server/pages/404.html': `<p>${planted}</p>` })).toBe(1);
  });
  it('fails when llms.txt.body was not prerendered', () => {
    expect(run({ '.next/server/app/index.html': '<p>ok</p>' })).toBe(1);
  });
  it('keeps the /about exemption', () => {
    expect(run({ ...clean, '.next/server/app/about.body': `Registered office: 1 ${planted}\n` })).toBe(0);
  });
});
