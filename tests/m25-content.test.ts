import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { renderHtml } from './helpers/render';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import M25Index from '@/app/emergency-tyre/m25/page';
import M25RangePage from '@/app/emergency-tyre/m25/[range]/page';
import SafetyPage from '@/app/safety/page';
import ServicePage from '@/app/services/[slug]/page';
import { m25References, pageClaims } from '@/content/factcheck';
import { m25Guide, m25Ranges } from '@/content/m25';
import { claim } from '@/lib/claims';
import { site } from '@/lib/config';
import { m25IndexMeta, m25Path, pageMeta } from '@/lib/routes';

// Vitest's JSX transform uses React.createElement; Next supplies the automatic runtime in production.
beforeEach(() => vi.stubGlobal('React', React));
afterEach(() => vi.unstubAllGlobals());

const jsonLd = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

describe('M25 depth and evidence', () => {
  it.each(m25Ranges)('$slug has meeting access, layout and approach evidence with no open local claims', (entry) => {
    expect(entry.meetingPoints.length).toBeGreaterThan(0);
    expect(entry.smartSections.length).toBeGreaterThan(0);
    expect(entry.approachRoads.body).toBeTruthy();
    expect(entry.factChecked).not.toBeNull();
    expect(pageClaims[entry.slug].every((c) => c.status === 'checked')).toBe(true);
    const blocks = [...entry.meetingPoints, ...entry.smartSections, entry.approachRoads, entry];
    for (const block of blocks) {
      expect(block.sourceRefs.length).toBeGreaterThan(0);
      for (const id of block.sourceRefs) {
        expect(m25References[id].status, `${entry.slug}: ${id}`).toBe('checked');
        expect(new URL(m25References[id].source).protocol).toBe('https:');
      }
    }
    for (const point of entry.meetingPoints) {
      expect(point.location).toBeTruthy();
      expect(point.access).toMatch(/signed|signs|entrance|access|direction|side/i);
    }
    expect(entry.title).toMatch(/^Flat Tyre on the M25 J/);
    expect(entry.metaDescription).toMatch(/at your vehicle where safe and lawful/);
    expect(entry.updatedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('preserves the Godstone layout exception and the separate J23–J27 all lane running section', () => {
    const godstone = m25Ranges.find((r) => r.slug === 'j6-j10')!;
    const north = m25Ranges.find((r) => r.slug === 'j22-j27')!;
    const layout = godstone.smartSections.map((s) => s.body).join(' ');
    expect(layout).toMatch(/short clockwise section west of J6/);
    expect(layout).toMatch(/remaining J6–J7 section, the hard shoulder is retained/);
    expect(layout).toMatch(/J7–J10 as controlled motorway/);
    expect(north.smartSections.map((s) => s.body).join(' ')).toMatch(/hard shoulder is permanently used as a traffic lane/);
    expect(godstone.meetingPoints.find((p) => p.name.includes('Cobham'))?.name).toContain('Extra');
    expect(godstone.meetingPoints.find((p) => p.name.includes('Clacket'))?.location).toContain('J5 and J6');
    expect(JSON.stringify(m25Ranges)).not.toMatch(/Cameras and detection systems can close|If you're stopped in a lane, On smart/);
  });

  it('takes M25 arrival times from the claims helper (confirmed 2026-12-13) and never the London maximum', () => {
    expect(site.claims.etaRangesConfirmed).toBe(true);
    expect(site.claims.motorwayPolicyConfirmed).toBe(true);
    const hedged = { ...site.claims, etaRangesConfirmed: false };
    for (const entry of m25Ranges) {
      expect(entry.etaText).toContain(claim('etaRanges', entry.slug));
      expect(claim('etaRanges', entry.slug, hedged)).not.toMatch(/\d+\s*[–-]\s*\d+ minutes/);
    }
  });
});

describe('M25 rendered sections', () => {
  it.each(m25Ranges)('$slug publishes a semantic junction table, local guidance, FAQs and matching schema', async (entry) => {
    const html = await renderHtml(await M25RangePage({ params: Promise.resolve({ range: entry.slug }) }));
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html).toContain('<table');
    expect(html).toContain('<caption');
    expect(html).toContain('<thead>');
    expect(html).toContain('scope="col"');
    expect(html.match(/scope="row"/g)).toHaveLength(entry.junctions.length);
    for (const heading of ['Meeting points and access', 'Smart motorway sections and hard shoulders', 'Approach roads']) expect(html).toContain(heading);
    for (const point of entry.meetingPoints) expect(html).toContain(point.name);
    expect(html.match(/<details[ >]/g)?.length).toBeGreaterThanOrEqual(4);
    const schemas = jsonLd(html);
    const faq = schemas.find((s) => s['@type'] === 'FAQPage');
    expect(faq.mainEntity.map((f: { name: string }) => f.name)).toEqual(entry.faqs.map((f) => f.q));
    expect(faq.mainEntity.map((f: { acceptedAnswer: { text: string } }) => f.acceptedAnswer.text)).toEqual(entry.faqs.map((f) => f.a));
    expect(schemas.find((s) => s['@type'] === 'BreadcrumbList').itemListElement.at(-1).item).toContain(m25Path(entry.slug));
    for (const id of entry.sourceRefs) expect(html).toContain(`href="${m25References[id].source}"`);
  });

  it('the hub explains emergency actions and links every junction range', () => {
    const html = renderToStaticMarkup(M25Index());
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html).toContain('including suitable hard shoulders');
    expect(html).not.toMatch(/we fit tyres off the motorway|never on the motorway itself/i);
    expect(html).toContain('Emergency areas and the SOS telephone');
    expect(html).toContain('Red X signs');
    expect(html).toContain('<ol');
    expect(html).toMatch(/call 999 immediately for police/i);
    expect(html).toContain('While stopped on the motorway carriageway, hard shoulder or in an emergency area, if you cannot get out safely');
    expect(html).toContain('If you are still stopped on the motorway and can get out safely');
    expect(html).toContain('hard shoulder or emergency area but cannot leave the car safely');
    expect(html).toContain('If you have not stopped near one, call 999 immediately for police');
    expect(m25Guide.emergencyAreas).toContain('must speak to the operator');
    for (const range of m25Ranges) expect(html).toContain(`href="${m25Path(range.slug)}"`);
    expect(jsonLd(html).some((s) => s['@type'] === 'BreadcrumbList')).toBe(true);
  });

  it('safety and motorway-service pages describe the M25 guide and carry an update date', async () => {
    const pages = [renderToStaticMarkup(SafetyPage()), await renderHtml(await ServicePage({ params: Promise.resolve({ slug: 'motorway-m25-callout' }) }))];
    for (const html of pages) expect(html).toMatch(/href="\/emergency-tyre\/m25"[^>]*>Flat tyre on the M25:/);
    for (const path of [m25IndexMeta.path, '/safety', '/services/motorway-m25-callout', ...m25Ranges.map((r) => m25Path(r.slug))]) {
      expect(pageMeta(path).updatedOn, path).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
