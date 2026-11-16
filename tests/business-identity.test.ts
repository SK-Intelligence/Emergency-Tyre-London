import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import AboutPage from '@/app/about/page';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { aboutEnabled, site } from '@/lib/config';
import { areas } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { allPages, aboutMeta } from '@/lib/routes';
import { claim, CLAIMS } from '@/lib/claims';

beforeEach(() => vi.stubGlobal('React', React));
afterEach(() => vi.unstubAllGlobals());

describe('owner-confirmed identity and separate London timing', () => {
  it('publishes only the supplied company identity and gates the About route', () => {
    expect(site.name).toBe('247 Emergency Tyres London');
    expect(site.companyNo).toBe('17575427');
    const html = renderToStaticMarkup(AboutPage());
    expect(html).toContain('Registered in England and Wales');
    expect(html).toContain('Registered office: 137 Wills Crescent, Whitton, Hounslow, England, TW3 2JF');
    expect(html).toContain('not a customer drop-in garage');
    expect(site.legalName).toBe('247 EMERGENCY TYRES LONDON LTD');
    expect(aboutEnabled()).toBe(true);
    expect(aboutEnabled({ ...site, about: null })).toBe(false);
    expect(aboutEnabled({ ...site, companyNo: null })).toBe(false);
    expect(aboutEnabled({ ...site, legalName: null })).toBe(false);
    expect(aboutEnabled({ ...site, registeredAddress: null })).toBe(false);
    expect(aboutEnabled({ ...site, registrationJurisdiction: null })).toBe(false);
    expect(aboutEnabled({ ...site, about: { intro: ' ', body: 'Body' } })).toBe(false);
    expect(aboutEnabled({ ...site, about: { intro: 'Intro', body: ' ' } })).toBe(false);
    expect(site.phone).toEqual({ display: '07941 547504', e164: '+447941547504' });
    expect(aboutMeta.description).toContain(site.legalName!);
    expect(aboutMeta.description).toContain(site.companyNo!);
    expect(aboutMeta.description.length).toBeLessThanOrEqual(155);
    expect(allPages.some((p) => p.path === '/about')).toBe(true);
  });
  it('applies the London maximum to London areas without enabling M25 ranges', () => {
    expect(areas).toHaveLength(24);
    expect(site.claims.londonArrivalConfirmed).toBe(true);
    expect(site.claims.etaRangesConfirmed).toBe(false);
    expect(Object.keys(CLAIMS.etaRanges.variants).sort()).toEqual(m25Ranges.map((range) => range.slug).sort());
    for (const area of areas) {
      if (area.outsideLondon) {
        // Slough and Spelthorne are outside Greater London: dispatch claim only, never the London maximum.
        expect(area.etaText).toBe(claim('dispatchMinutes', 'areaEta'));
        expect(`${area.title} ${area.metaDescription} ${area.h1} ${area.intro}`).not.toMatch(/\bin (west |south-west )?London\b/i);
      } else expect(area.etaText).toContain(claim('londonArrival', 'area'));
      expect(area.etaText).not.toMatch(/longer|add time|30–|35–/);
      expect(area.updatedOn).toBe('2026-11-16');
    }
    for (const range of m25Ranges) {
      expect(range.etaText).not.toContain('15–20');
      expect(range.etaText).toContain("We'll give you an honest arrival time on the phone.");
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
      return { ...actual, site: configured, aboutEnabled: () => actual.aboutEnabled(configured) };
    });
    const { default: AboutPage } = await import('@/app/about/page');
    expect(() => AboutPage()).toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    const { allPages: configuredPages } = await import('@/lib/routes');
    expect(configuredPages.some((page) => page.path === '/about')).toBe(false);
    const { default: sitemap } = await import('@/app/sitemap');
    expect(sitemap().some((entry) => entry.url.endsWith('/about'))).toBe(false);
  });
});
