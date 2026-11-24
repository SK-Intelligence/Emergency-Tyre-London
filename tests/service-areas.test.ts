import { describe, expect, it } from 'vitest';
import { areas } from '@/content/areas';
import { beyondLondonAreas } from '@/content/pages';
import { site } from '@/lib/config';

const GBP_AREAS = [
  'Barnet', 'Bromley', 'Dacorum', 'Dartford', 'Enfield', 'Epping Forest', 'Gravesham', 'Guildford', 'Havering', 'Hertsmere',
  'Hillingdon', 'Hounslow', 'Reigate and Banstead', 'Runnymede', 'Sevenoaks', 'South Bucks', 'Tandridge', 'Thurrock',
  'Welwyn Hatfield', 'Windsor and Maidenhead',
];
const gbp = site.serviceAreas.filter((a) => a.gbp);

describe('site.serviceAreas (GBP areas)', () => {
  it('has exactly the 20 GBP areas flagged gbp, once each', () => {
    expect(gbp.map((a) => a.name).sort((a, b) => a.localeCompare(b))).toEqual(GBP_AREAS);
    // The extra areaServed rows (Greater London, corridors, region pages) never repeat a name.
    expect(new Set(site.serviceAreas.map((a) => a.name)).size).toBe(site.serviceAreas.length);
  });
  it('only carries a slug where the area page exists', () => {
    for (const a of site.serviceAreas) if (a.slug) expect(areas.some((p) => p.slug === a.slug)).toBe(true);
  });
  it('every GBP name is on the hub: as an area page link or in the plain-text list', () => {
    for (const a of gbp) {
      const onHub = a.slug ? areas.some((p) => p.slug === a.slug) : beyondLondonAreas.some((b) => b.name === a.name);
      expect(onHub, a.name).toBe(true);
    }
    expect(beyondLondonAreas.every((a) => a.gbp && !a.slug)).toBe(true);
    for (const slug of ['sevenoaks', 'epping-forest', 'havering']) expect(beyondLondonAreas.map((a) => a.slug)).not.toContain(slug);
  });
});
