// seo-round3 Gd: /tyre-size-guide. Educational reference only: every section is sourced, the load and speed
// figures match the standard tables, and the copy makes no business claim (no price, timing or claim marker).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GuideHero } from '@/components/content/heroes/GuideHero';
import { exampleSize, guide, loadIndexTable, speedTable } from '@/content/guide';
import { services } from '@/content/services';
import { CLAIMS, type ClaimKey, firmStrings, hedgedStrings } from '@/lib/claims';
import { pageJsonLd } from '@/lib/jsonld';
import { allPages, guideMeta } from '@/lib/routes';

(globalThis as unknown as { React: typeof React }).React = React;

// Reference values, pinned here independently of content/guide.ts (standard load-index and speed-symbol tables).
const LOAD_KG: Record<number, number> = { 82: 475, 85: 515, 88: 560, 91: 615, 94: 670, 97: 730, 100: 800, 103: 875, 106: 950, 109: 1030 };
const SPEED: Record<string, [number, number]> = { Q: [160, 99], R: [170, 106], S: [180, 112], T: [190, 118], H: [210, 130], V: [240, 149], W: [270, 168], Y: [300, 186] };

const allText = [
  guide.intro,
  guide.answer.q,
  guide.answer.a,
  ...guide.sections.flatMap((s) => [s.heading, s.body, ...(s.table ? [s.table.caption, ...s.table.rows.flat()] : [])]),
  ...guide.faqs.flatMap((f) => [f.q, f.a]),
].join('\n');

describe('tyre size guide content', () => {
  it('covers every planned section', () => {
    const headings = guide.sections.map((s) => s.heading.toLowerCase()).join(' | ');
    for (const topic of ['width', 'load index', 'speed rating', 'xl', 'run-flat', 'hl', 'dot', 'm+s', 'tread depth']) expect(headings, topic).toContain(topic);
  });

  it.each(guide.sections.map((s) => [s.heading, s] as const))('%s: lists at least one https source', (_, s) => {
    expect(s.sources.length).toBeGreaterThanOrEqual(1);
    for (const src of s.sources) expect(src.url).toMatch(/^https:\/\//);
  });

  it('the tread section cites gov.uk or legislation.gov.uk and states 1.6 mm', () => {
    const tread = guide.sections.find((s) => /tread depth/i.test(s.heading))!;
    expect(tread.body).toMatch(/1\.6 mm/);
    expect(tread.sources.some((s) => /(^|\.)gov\.uk\//.test(new URL(s.url).hostname + '/'))).toBe(true);
  });

  it('load index values match the reference table', () => {
    expect(loadIndexTable.length).toBeGreaterThanOrEqual(5);
    for (const [index, kg] of loadIndexTable) expect(kg, `LI ${index}`).toBe(LOAD_KG[index]);
  });

  it('speed symbol values match the reference table', () => {
    expect(speedTable.length).toBeGreaterThanOrEqual(5);
    for (const [s, kmh, mph] of speedTable) expect([kmh, mph], s).toEqual(SPEED[s]);
  });

  it('the worked example agrees with the tables (91 = 615 kg, V = 240 km/h)', () => {
    expect(LOAD_KG[Number(exampleSize.load)]).toBe(615);
    expect(SPEED[exampleSize.speed][0]).toBe(240);
    expect(guide.answer.a).toContain('615 kg');
    expect(guide.answer.a).toContain('240 km/h');
  });

  it('has no £, no timing and no business claim markers', () => {
    expect(allText).not.toMatch(/£/);
    expect(allText).not.toMatch(/\d+\s?(min|mins|minutes|hours?)\b/i);
    expect(allText).not.toMatch(/24\s*\/\s*7|24[\s-]hours?|roadside|in stock|we carry|arriv|dispatch/i);
    for (const key of Object.keys(CLAIMS) as ClaimKey[]) {
      const texts = [...CLAIMS[key].markers, ...firmStrings(key), ...hedgedStrings(key)].filter((x) => x.trim().length > 3);
      for (const t of texts) expect(allText.toLowerCase(), `${key}: ${t}`).not.toContain(t.toLowerCase());
    }
  });

  it('the intro is not a near copy of any service page (5-word shingle Jaccard <= 0.20)', () => {
    const shingles = (text: string) => {
      const w = text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/);
      return new Set(w.slice(0, -4).map((_, i) => w.slice(i, i + 5).join(' ')));
    };
    const a = shingles(guide.intro);
    for (const s of services)
      for (const t of [s.intro, ...s.sections.map((x) => x.body)]) {
        const b = shingles(t);
        const common = [...a].filter((x) => b.has(x)).length;
        expect(common / (a.size + b.size - common || 1), s.slug).toBeLessThanOrEqual(0.2);
      }
  });
});

describe('tyre size guide wiring', () => {
  it('content/guide.ts is data only: no server-only, registered-office or routes import', () => {
    const src = readFileSync(join(process.cwd(), 'content/guide.ts'), 'utf8');
    const imports = src.split('\n').filter((l) => /^\s*(import|export .* from)\b/.test(l));
    expect(imports).toEqual([]);
    expect(src).not.toMatch(/require\(|import\(/);
  });

  it('is in the page table with its own meta', () => {
    expect(allPages.map((p) => p.path)).toContain('/tyre-size-guide');
    expect(guideMeta.title.length).toBeLessThanOrEqual(60);
  });

  it('page JSON-LD is a WebPage with no Service node, address or rating', () => {
    const nodes = (pageJsonLd('/tyre-size-guide') as unknown as { '@graph': Array<Record<string, unknown>> })['@graph'];
    expect(nodes.filter((n) => String(n['@type']).endsWith('Page')).map((n) => n['@type'])).toEqual(['WebPage']);
    expect(nodes.some((n) => n['@type'] === 'Service')).toBe(false);
    expect(JSON.stringify(nodes)).not.toMatch(/"(address|geo|aggregateRating|review)"/);
  });

  it('the hero leads with a titled, described SVG of the sidewall and no photo or price', () => {
    const html = renderToStaticMarkup(
      React.createElement(GuideHero, {
        base: { h1: guideMeta.h1, lede: 'Lede.', source: '/tyre-size-guide', breadcrumbs: null },
        sectionHeadings: { size: 'Width', load: 'Load index', speed: 'Speed rating' },
      }),
    );
    expect(html).toMatch(/<svg[^>]*role="img"/);
    expect(html).toMatch(/<title id="guide-svg-title">Tyre sidewall marked 205\/55 R16 91V<\/title>/);
    expect(html).toMatch(/<desc id="guide-svg-desc">/);
    expect(html).not.toMatch(/<img/);
    expect(html).not.toContain('Tyres from');
  });
});
