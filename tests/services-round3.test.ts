// seo-round3 S: the van, booked and HGV service pages. The owner confirmed these three offerings only, so the
// pages may not borrow the emergency service's claims: no 24/7, no roadside cover, no stock, no timings, and no
// price figure other than the owner-confirmed "tyres from" amount. Checked on the content and on the rendered hero.
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { ServiceHero } from '@/components/content/heroes/ServiceHeroes';
import { PHOTOS, SERVICE_PHOTO, servicePhoto } from '@/components/content/heroes/photos';
import { EMERGENCY_SERVICE_SLUG, emergencyLinkLabel, getService, services } from '@/content/services';
import type { ServiceEntry } from '@/content/types';
import { CLAIMS, firmStrings, hedgedStrings } from '@/lib/claims';
import { site } from '@/lib/config';
import { pageJsonLd } from '@/lib/jsonld';

(globalThis as unknown as { React: typeof React }).React = React;

const NEW_SLUGS = ['van-tyres', 'booked-mobile-tyre-fitting', 'truck-hgv-tyres'] as const;
const entry = (slug: string): ServiceEntry => {
  const s = getService(slug);
  if (!s) throw new Error(`missing service ${slug}`);
  return s;
};

/** Everything the page body renders from the entry: answer, intro, sections, FAQs, plus meta. */
const copy = (s: ServiceEntry) =>
  [s.title, s.metaDescription, s.h1, s.intro, s.answer?.q, s.answer?.a, ...s.sections.flatMap((x) => [x.heading, x.body]), ...s.faqs.flatMap((f) => [f.q, f.a])]
    .filter(Boolean)
    .join('\n');

const FORBIDDEN = [/24\s*\/\s*7/i, /24[\s-]hours?/i, /roadside/i, /in stock/i, /we carry/i, /\bstock\b/i];
/** The claim's markers and every rendered variant (firm and hedged) of the dispatch and London-arrival claims. */
const claimTexts = (key: 'dispatchMinutes' | 'londonArrival') =>
  [...CLAIMS[key].markers, ...firmStrings(key), ...hedgedStrings(key)].map((x) => x.trim()).filter((x) => x.length > 3);
const hero = (s: ServiceEntry) =>
  renderToStaticMarkup(React.createElement(ServiceHero, { base: { h1: s.h1, lede: 'Lede.', source: `/services/${s.slug}`, breadcrumbs: null }, service: s }));

describe.each(NEW_SLUGS)('service %s', (slug) => {
  const s = entry(slug);
  const text = copy(s);

  it('is an offering-only page', () => {
    expect(s.offeringOnly).toBeDefined();
  });

  it('has an answer, 2-4 sections and 3-4 FAQs', () => {
    expect(s.answer).toBeDefined();
    expect(s.sections.length).toBeGreaterThanOrEqual(2);
    expect(s.sections.length).toBeLessThanOrEqual(4);
    expect(s.faqs.length).toBeGreaterThanOrEqual(3);
    expect(s.faqs.length).toBeLessThanOrEqual(4);
  });

  it('says nothing about 24/7, roadside cover, stock or "we carry"', () => {
    for (const re of FORBIDDEN) expect(text, String(re)).not.toMatch(re);
  });

  it('makes no dispatch or arrival claim', () => {
    for (const key of ['dispatchMinutes', 'londonArrival'] as const)
      for (const m of claimTexts(key)) expect(text.toLowerCase(), `${key}: ${m}`).not.toContain(m.toLowerCase());
  });

  it('gives no timings in minutes or hours', () => {
    expect(text).not.toMatch(/\d+\s?(min|mins|minutes|hours?)\b/i);
  });

  it('shows no £ figure other than the owner-confirmed tyres-from price', () => {
    for (const m of text.match(/£\s?[\d,]+/g) ?? []) expect(m.replace(/\s/g, '')).toBe(`£${site.trust.tyresFromGbp}`);
  });

  it('cites at least one https source', () => {
    expect(s.sources?.length ?? 0).toBeGreaterThanOrEqual(1);
    for (const src of s.sources ?? []) {
      expect(src.url).toMatch(/^https:\/\//);
      expect(src.label.trim()).not.toBe('');
    }
  });

  it('has its own photo, not the fallback', () => {
    expect(SERVICE_PHOTO[slug]).toBeDefined();
    expect(servicePhoto(slug)).not.toBe(PHOTOS.roadsideCallout);
  });

  it('the rendered hero drops the roadside tick and carries no 24/7 or timing claim of its own', () => {
    const html = hero(s);
    // Visible text only: markup (file names, alt text) is stripped before the roadside check.
    const visible = html.replace(/<[^>]+>/g, ' ');
    expect(visible).not.toMatch(/roadside/i);
    expect(visible).toContain(s.offeringOnly!.eyebrow);
    // The only "24/7" allowed in the hero are the site-wide contact lines, owner-confirmed claims about the team
    // and the phone (teamMessage247, personAnswers247), never about this offering.
    const siteWide = [...firmStrings('teamMessage247'), ...firmStrings('personAnswers247')];
    const rest = siteWide.reduce((t, x) => t.split(x).join(' '), visible);
    expect(rest).not.toMatch(/24\s*\/\s*7/);
    for (const key of ['dispatchMinutes', 'londonArrival'] as const) for (const m of claimTexts(key)) expect(rest).not.toContain(m);
    if (!s.offeringOnly!.fromPrice) expect(html).not.toContain('Tyres from');
  });
});

describe('round-3 services', () => {
  it('the emergency service exists, and the label the new pages use for it carries no 24/7, roadside or timing words', () => {
    expect(getService(EMERGENCY_SERVICE_SLUG)).toBeDefined();
    for (const re of FORBIDDEN) expect(emergencyLinkLabel, String(re)).not.toMatch(re);
    for (const key of ['dispatchMinutes', 'londonArrival'] as const)
      for (const m of claimTexts(key)) expect(emergencyLinkLabel.toLowerCase()).not.toContain(m.toLowerCase());
    expect(emergencyLinkLabel).not.toMatch(/\d/);
  });

  it('van and HGV pages do not show the "Tyres from" figure (it is a car tyre price)', () => {
    expect(entry('van-tyres').offeringOnly?.fromPrice).toBe(false);
    expect(entry('truck-hgv-tyres').offeringOnly?.fromPrice).toBe(false);
  });

  it('the booked page agrees a time on the phone and states no lead time', () => {
    const t = copy(entry('booked-mobile-tyre-fitting'));
    expect(t).toMatch(/agree a time with you on the phone/);
    expect(t).not.toMatch(/same[- ]day|next[- ]day|within|tomorrow|today/i);
  });

  it('the HGV page states the 1 mm limit and names DVSA or gov.uk as a source', () => {
    const s = entry('truck-hgv-tyres');
    expect(copy(s)).toMatch(/1 mm/);
    expect(s.sources?.some((x) => /gov\.uk/.test(x.url))).toBe(true);
  });

  it('the HGV page names no vehicle classes or weights beyond the legal 3.5 t threshold', () => {
    expect(copy(entry('truck-hgv-tyres'))).not.toMatch(/\b(class [1-3]|C1|C\+E|44\s?t|tonnes? and over|artic)/i);
  });

  it('existing services keep the default hero (the roadside tick and the eyebrow)', () => {
    for (const s of services.filter((x) => !x.offeringOnly)) {
      const html = hero(s);
      expect(html, s.slug).toMatch(/Roadside, home or work/);
    }
  });
});

describe('round-3 service page render', () => {
  const render = async (slug: string) => {
    const { default: ServicePage } = await import('@/app/services/[slug]/page');
    return renderToStaticMarkup(await ServicePage({ params: Promise.resolve({ slug }) }));
  };

  it('the HGV page links the London areas (owner confirmed HGV work across London, 2026-12-15)', async () => {
    const html = await render('truck-hgv-tyres');
    expect(html).toContain('/mobile-tyre-fitting/central-london');
  });

  it.each(['van-tyres', 'truck-hgv-tyres'])('%s renders no "Tyres from" CTA pill and no emergency prices link', async (slug) => {
    const html = await render(slug);
    expect(html).not.toContain('Tyres from');
    expect(html).not.toContain('Emergency tyre fitting prices');
  });

  it('the HGV Service node lists the London service areas', () => {
    const node = (pageJsonLd('/services/truck-hgv-tyres') as any)['@graph'].find((n: any) => n['@type'] === 'Service');
    expect(node).toBeDefined();
    expect(Array.isArray(node.areaServed) && node.areaServed.length).toBeGreaterThan(0);
  });

  it('the van page uses the neutral van photo, not the blowout photo', () => {
    expect(servicePhoto('van-tyres')).toBe(PHOTOS.van);
    expect(servicePhoto('van-tyres')).not.toBe(PHOTOS.vanBlowout);
  });
});
