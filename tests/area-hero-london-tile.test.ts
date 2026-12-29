// L0 (seo-round3): the London-arrival stat tile travels through the page-type hero props. It must show on
// Greater London area pages only, never on the outside-London pages or the areas index.
import { existsSync, readFileSync, statSync } from 'node:fs';
import * as React from 'react';
import { renderHtml } from './helpers/render';
import { describe, expect, it } from 'vitest';
import { AreaHero, AreasIndexHero } from '@/components/content/heroes/AreaHeroes';
import type { HeroBase } from '@/components/content/heroes/parts';
import { areas } from '@/content/areas';
import { claim } from '@/lib/claims';
import { areaPath } from '@/lib/routes';

// Vitest compiles JSX with the classic runtime; give it React without touching vitest.config.ts.
(globalThis as unknown as { React: typeof React }).React = React;

const TILE_LABEL = 'max wait in London';
const OUTSIDE = ['slough', 'spelthorne', 'sevenoaks', 'epping-forest', 'reigate-and-banstead', 'windsor-and-maidenhead', 'gravesham', 'tandridge', 'beaconsfield-gerrards-cross', 'guildford', 'dacorum', 'dartford', 'st-albans', 'runnymede', 'welwyn-hatfield', 'elmbridge', 'hertsmere', 'thurrock', 'epsom-and-ewell', 'milton-keynes', 'bedford', 'aylesbury', 'oxford', 'cambridge', 'northampton', 'coventry', 'birmingham', 'leicester', 'stevenage', 'harlow', 'chelmsford', 'basildon', 'maidstone', 'bracknell', 'basingstoke', 'watford', 'luton', 'high-wycombe', 'reading', 'woking', 'crawley'];

function base(path: string, h1: string): HeroBase {
  return { h1, lede: 'Lede.', source: path, breadcrumbs: null };
}

const render = async (el: React.ReactElement) => (await renderHtml(el)).replace(/&#x27;/g, "'");

describe('AreaHero London-arrival tile', () => {
  it('the tile has a real figure to show (otherwise this test proves nothing)', () => {
    expect(claim('londonArrival', 'statTile')).not.toBe('');
  });

  it('the outside-London areas are exactly the outsideLondon set', () => {
    expect(areas.filter((a) => a.outsideLondon).map((a) => a.slug).sort()).toEqual([...OUTSIDE].sort());
  });

  for (const area of areas) {
    const expected = !area.outsideLondon;
    it(`${area.slug}: tile ${expected ? 'shown' : 'hidden'}`, async () => {
      const html = await render(React.createElement(AreaHero, { base: base(areaPath(area.slug), area.h1), area }));
      expect(html.includes(TILE_LABEL)).toBe(expected);
      expect(html.includes(claim('londonArrival', 'statTile'))).toBe(expected);
    });
  }

  it('outside London, the hero names the county for a far town and says "just outside London" for the rest', async () => {
    for (const area of areas.filter((a) => a.outsideLondon)) {
      const html = await render(React.createElement(AreaHero, { base: base(areaPath(area.slug), area.h1), area }));
      expect(html.includes('just outside London'), area.slug).toBe(!area.county);
      if (area.county) expect(html, area.slug).toContain(`· ${area.county}`);
    }
  });

  it('the areas index hero never shows it', async () => {
    const hubs = areas.filter((a) => a.kind === 'hub');
    const html = await render(React.createElement(AreasIndexHero, { base: base('/mobile-tyre-fitting', 'Areas'), hubs }));
    expect(html).not.toContain(TILE_LABEL);
  });
});

// Built output (after `npm run build`), same convention as claims-built: skipped without a fresh build unless
// CLAIMS_BUILT_REQUIRED=1. Checks the prerendered HTML a visitor actually gets.
const BUILT = '.next/server/app/mobile-tyre-fitting';
const builtFresh = (() => {
  if (!existsSync('.next/BUILD_ID') || !existsSync(`${BUILT}/croydon.html`)) return false;
  const built = statSync('.next/BUILD_ID').mtimeMs;
  return ['components/content/heroes/AreaHeroes.tsx', 'components/home/TrustTiles.tsx', 'content/areas.ts', 'lib/claims.ts', 'lib/config.ts'].every((f) => statSync(f).mtimeMs <= built);
})();
const builtRequired = process.env.CLAIMS_BUILT_REQUIRED === '1';

describe.skipIf(!builtFresh && !builtRequired)('built area pages: London max-wait tile', () => {
  const html = (slug: string) => readFileSync(`${BUILT}/${slug}.html`, 'utf8');
  const tile = claim('londonArrival', 'statTile');

  it('the build is fresh', () => expect(builtFresh).toBe(true));

  it('/mobile-tyre-fitting/croydon shows the London max-wait tile', () => {
    const h = html('croydon');
    expect(h).toContain(TILE_LABEL);
    expect(h).toContain(tile);
  });

  it('/mobile-tyre-fitting/slough has no London max-wait text', () => {
    const h = html('slough');
    expect(h).not.toContain(TILE_LABEL);
    expect(h).not.toContain(tile);
  });
});
