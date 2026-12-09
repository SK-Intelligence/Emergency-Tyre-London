// L0 (seo-round3): the London-arrival stat tile travels through the page-type hero props. It must show on
// Greater London area pages only, never on the outside-London pages or the areas index.
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AreaHero, AreasIndexHero } from '@/components/content/heroes/AreaHeroes';
import type { HeroBase } from '@/components/content/heroes/parts';
import { areas } from '@/content/areas';
import { claim } from '@/lib/claims';
import { areaPath } from '@/lib/routes';

// Vitest compiles JSX with the classic runtime; give it React without touching vitest.config.ts.
(globalThis as unknown as { React: typeof React }).React = React;

const TILE_LABEL = 'max wait in London';
const OUTSIDE = ['slough', 'spelthorne', 'sevenoaks', 'epping-forest'];

function base(path: string, h1: string): HeroBase {
  return { h1, lede: 'Lede.', source: path, breadcrumbs: null };
}

const render = (el: React.ReactElement) => renderToStaticMarkup(el).replace(/&#x27;/g, "'");

describe('AreaHero London-arrival tile', () => {
  it('the tile has a real figure to show (otherwise this test proves nothing)', () => {
    expect(claim('londonArrival', 'statTile')).not.toBe('');
  });

  it('the four outside-London areas are exactly the outsideLondon set', () => {
    expect(areas.filter((a) => a.outsideLondon).map((a) => a.slug).sort()).toEqual([...OUTSIDE].sort());
  });

  for (const area of areas) {
    const expected = !area.outsideLondon;
    it(`${area.slug}: tile ${expected ? 'shown' : 'hidden'}`, () => {
      const html = render(React.createElement(AreaHero, { base: base(areaPath(area.slug), area.h1), area }));
      expect(html.includes(TILE_LABEL)).toBe(expected);
      expect(html.includes(claim('londonArrival', 'statTile'))).toBe(expected);
    });
  }

  it('the areas index hero never shows it', () => {
    const hubs = areas.filter((a) => a.kind === 'hub');
    const html = render(React.createElement(AreasIndexHero, { base: base('/mobile-tyre-fitting', 'Areas'), hubs }));
    expect(html).not.toContain(TILE_LABEL);
  });
});
