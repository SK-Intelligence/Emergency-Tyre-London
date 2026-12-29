// Every GBP area now has its own page, so beyondLondonAreas is empty. The home page and the areas page must not
// show a list heading or a "We also cover" sentence with nothing after it.
import * as React from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import AreasIndex from '@/app/mobile-tyre-fitting/page';
import { AreasWeCover } from '@/components/home/AreasWeCover';
import { beyondLondonAreas, beyondLondonSection } from '@/content/pages';
import { renderHtml } from './helpers/render';

const TOWN = { name: 'Testtown', kind: 'district', towns: ['Testville'], gbp: true } as const;
const text = async (el: React.ReactElement) =>
  (await renderHtml(el)).replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, '|');
const plain = (s: string) => s.replace(/\|+/g, '');

const original = [...beyondLondonAreas];
const setAreas = (rows: typeof beyondLondonAreas) => { beyondLondonAreas.splice(0, beyondLondonAreas.length, ...rows); };
afterEach(() => setAreas(original));

describe('no areas without a page', () => {
  beforeEach(() => setAreas([]));

  it('home: drops "We also cover" and keeps the link as a full sentence', async () => {
    const home = await text(React.createElement(AreasWeCover));
    expect(home).not.toContain('We also cover');
    expect(plain(home)).toMatch(/See the full list on the areas page\.$/);
  });

  it('areas page: drops the section but still says what to do if a town is not listed', async () => {
    const page = await text(React.createElement(AreasIndex));
    expect(page).not.toContain(beyondLondonSection.heading);
    expect(page).not.toContain('Beyond the area guides above');
    expect(page.split(beyondLondonSection.notListed)).toHaveLength(2);
  });
});

describe('one area without a page', () => {
  beforeEach(() => setAreas([TOWN]));

  it('home: names it', async () => {
    expect(plain(await text(React.createElement(AreasWeCover)))).toContain('We also cover Testtown. See the full list on the areas page.');
  });

  it('areas page: shows the section, the area and its towns, and the advice once', async () => {
    const page = await text(React.createElement(AreasIndex));
    for (const s of [beyondLondonSection.heading, 'Testtown', 'Testville']) expect(page).toContain(s);
    expect(page.split(beyondLondonSection.notListed)).toHaveLength(2);
  });
});
