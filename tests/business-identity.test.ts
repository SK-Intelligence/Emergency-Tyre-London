import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import AboutPage from '@/app/about/page';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { site } from '@/lib/config';
import { aboutEnabled, registeredOffice } from '@/lib/registered-office';
import { formatLegal } from '@/lib/address';
import { areas } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { allPages, aboutMeta } from '@/lib/routes';
import { claim, CLAIMS } from '@/lib/claims';

beforeEach(() => vi.stubGlobal('React', React));
afterEach(() => vi.unstubAllGlobals());

const PILOT_DISTRICTS = ['sevenoaks', 'epping-forest', 'reigate-and-banstead', 'windsor-and-maidenhead', 'gravesham', 'tandridge', 'beaconsfield-gerrards-cross', 'guildford', 'dacorum', 'dartford', 'st-albans', 'runnymede', 'welwyn-hatfield', 'elmbridge', 'hertsmere', 'thurrock', 'epsom-and-ewell', 'milton-keynes', 'bedford', 'aylesbury', 'oxford', 'cambridge', 'northampton', 'coventry', 'birmingham', 'leicester', 'stevenage', 'harlow', 'chelmsford', 'basildon', 'maidstone', 'bracknell', 'basingstoke', 'watford', 'luton', 'high-wycombe', 'reading', 'woking', 'crawley'];

/** Baseline area slugs and their pinned updatedOn. Any slug not listed here is new and must be dated on or after NEW_PAGE_MIN_UPDATED_ON. */
const UPDATED_ON: Record<string, string> = {
  'central-london': '2026-11-16',
  'north-london': '2026-11-16',
  'south-london': '2026-11-16',
  'east-london': '2026-12-13',
  'west-london': '2026-11-16',
  'barnet': '2026-11-16',
  'enfield': '2026-11-16',
  'brent': '2026-11-16',
  'ealing': '2026-11-16',
  'hounslow': '2026-11-16',
  'croydon': '2026-11-16',
  'bromley': '2026-11-16',
  'greenwich': '2026-12-13',
  'newham': '2026-11-16',
  'kingston': '2026-11-16',
  'redbridge': '2026-11-16',
  'hillingdon': '2026-11-16',
  'harrow': '2026-11-16',
  'lambeth': '2026-11-16',
  'richmond': '2026-11-16',
  'hammersmith-fulham': '2026-11-16',
  'slough': '2026-11-16',
  'spelthorne': '2026-11-16',
  'sevenoaks': '2026-11-24',
  'epping-forest': '2026-11-24',
  'havering': '2026-11-24',
  'a406-north-circular': '2026-11-16',
};
const NEW_PAGE_MIN_UPDATED_ON = '2026-12-08';

describe('owner-confirmed identity and separate London timing', () => {
  it('publishes only the supplied company identity and gates the About route', () => {
    expect(site.name).toBe('247 Emergency Tyres London');
    expect(site.companyNo).toBe('17575427');
    const html = renderToStaticMarkup(AboutPage());
    expect(html).toContain('Registered in England and Wales');
    expect(formatLegal(registeredOffice!)).toBe('137 Wills Crescent, Whitton, Hounslow, England, TW3 2JF');
    expect(html).toContain(`Registered office: ${formatLegal(registeredOffice!)}.`);
    expect(html).toContain('not a customer drop-in garage');
    expect(site.legalName).toBe('247 EMERGENCY TYRES LONDON LTD');
    const facts = { ...site, registeredOffice };
    expect(aboutEnabled()).toBe(true);
    expect(aboutEnabled({ ...facts, about: null })).toBe(false);
    expect(aboutEnabled({ ...facts, companyNo: null })).toBe(false);
    expect(aboutEnabled({ ...facts, legalName: null })).toBe(false);
    expect(aboutEnabled({ ...facts, registeredOffice: null })).toBe(false);
    for (const field of ['streetAddress', 'addressLocality', 'postalCode'] as const)
      expect(aboutEnabled({ ...facts, registeredOffice: { ...registeredOffice!, [field]: ' ' } }), field).toBe(false);
    expect(aboutEnabled({ ...facts, registrationJurisdiction: null })).toBe(false);
    expect(aboutEnabled({ ...facts, about: { intro: ' ', body: 'Body' } })).toBe(false);
    expect(aboutEnabled({ ...facts, about: { intro: 'Intro', body: ' ' } })).toBe(false);
    expect(site.phone).toEqual({ display: '07882 375227', e164: '+447882375227' });
    expect(aboutMeta.description).toContain(site.legalName!);
    expect(aboutMeta.description).toContain(site.companyNo!);
    expect(aboutMeta.description.length).toBeLessThanOrEqual(155);
    expect(allPages.some((p) => p.path === '/about')).toBe(true);
  });
  it('applies the London maximum to London areas; M25 ranges are separate and owner-confirmed (2026-12-13)', () => {
    expect(areas.map((a) => a.slug)).toEqual(expect.arrayContaining(Object.keys(UPDATED_ON)));
    expect(site.claims.londonArrivalConfirmed).toBe(true);
    expect(site.claims.etaRangesConfirmed).toBe(true);
    expect(Object.keys(CLAIMS.etaRanges.variants).sort()).toEqual(m25Ranges.map((range) => range.slug).sort());
    for (const area of areas) {
      if (PILOT_DISTRICTS.includes(area.slug)) {
        // Districts outside London: the owner's town arrival time (2026-12-29), never the London maximum.
        expect(area.etaText).toBe(claim('townArrival', 'area'));
        expect(area.etaText).not.toContain(claim('londonArrival', 'area'));
        expect(`${area.title} ${area.metaDescription} ${area.h1} ${area.intro}`).not.toMatch(/\bin (west |south-west )?London\b/i);
      } else if (area.outsideLondon) {
        // Slough and Spelthorne are outside Greater London: dispatch and town arrival, never the London maximum.
        expect(area.etaText).toBe(`${claim('dispatchMinutes', 'areaEta')} ${claim('townArrival', 'area')}`);
        expect(`${area.title} ${area.metaDescription} ${area.h1} ${area.intro}`).not.toMatch(/\bin (west |south-west )?London\b/i);
      } else expect(area.etaText).toContain(claim('londonArrival', 'area'));
      expect(area.etaText).not.toMatch(/longer|add time|30–|35–/);
      expect(area.updatedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const earliestUpdate = UPDATED_ON[area.slug] ?? NEW_PAGE_MIN_UPDATED_ON;
      expect((area.updatedOn ?? '') >= earliestUpdate, `${area.slug} updatedOn`).toBe(true);
    }
    for (const range of m25Ranges) {
      expect(range.etaText).not.toContain('10–15');
      expect(range.etaText).toContain(claim('etaRanges', range.slug));
    }
  });
});

// Exercise the route and discovery surfaces with the feature disabled, not only its predicate.
describe('About with incomplete configuration', () => {
  afterEach(() => {
    vi.doUnmock('@/lib/config');
    vi.resetModules();
  });
  it('returns not-found and omits the route from the sitemap when About content is absent', async () => {
    vi.resetModules();
    vi.doMock('@/lib/config', async () => {
      const actual = await vi.importActual<typeof import('@/lib/config')>('@/lib/config');
      const configured = { ...actual.site, about: null };
      return { ...actual, site: configured };
    });
    const { default: AboutPage } = await import('@/app/about/page');
    expect(() => AboutPage()).toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    const { allPages: configuredPages } = await import('@/lib/routes');
    expect(configuredPages.some((page) => page.path === '/about')).toBe(false);
    const { default: sitemap } = await import('@/app/sitemap');
    expect(sitemap().some((entry) => entry.url.endsWith('/about'))).toBe(false);
  });
});
