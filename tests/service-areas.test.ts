import { describe, expect, it } from 'vitest';
import { areas } from '@/content/areas';
import { hubSections } from '@/content/pages';
import { site } from '@/lib/config';

describe('site.serviceAreas (GBP areas)', () => {
  it('lists the 20 GBP areas, once each', () => {
    expect(site.serviceAreas.filter((a) => a.gbp)).toHaveLength(20);
    expect(new Set(site.serviceAreas.map((a) => a.name)).size).toBe(20);
  });
  it('only carries a slug where the area page exists', () => {
    for (const a of site.serviceAreas) if (a.slug) expect(areas.some((p) => p.slug === a.slug)).toBe(true);
  });
  it('names every district outside London in the hub section', () => {
    const body = hubSections.areas.map((s) => s.body).join('\n');
    for (const a of site.serviceAreas.filter((x) => x.gbp && x.kind === 'district')) expect(body).toContain(a.name);
  });
});
