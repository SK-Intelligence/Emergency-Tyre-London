import { describe, expect, it } from 'vitest';
import { areas } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { services } from '@/content/services';
import { pageClaims } from '@/content/factcheck';
import { site } from '@/lib/config';

// L4 pilot pages (2026-11-24): Sevenoaks, Epping Forest, Havering. Same standard as borough-expansion.test.ts:
// five reviewed primary-source facts per page, at least 3 distinct sources, none repeated on another area page,
// each present in the page copy and in a 'checked' worksheet claim for the same source.
const evidence: Record<string, { kind: 'district' | 'borough'; facts: ReadonlyArray<{ phrase: string; source: string }> }> = {
  sevenoaks: {
    kind: 'district',
    facts: [
      { phrase: 'maximum headroom clearance of 2.1 metres', source: 'https://www.sevenoaks.gov.uk/sevenoakscarpark' },
      { phrase: 'Suffolk Way has 221 short stay spaces', source: 'https://sevenoaks.gov.uk/directory_record/14/suffolk_way_sevenoaks_tn13_1lw' },
      { phrase: 'Bradbourne car park has 420 spaces', source: 'https://www.sevenoaks.gov.uk/directory_record/18/bradbourne_sevenoaks_tn13_3yd' },
      { phrase: 'Park Road car park in Swanley has 34 spaces', source: 'https://www.sevenoaks.gov.uk/directory_record/20/park_road_swanley_br8_8ah' },
      { phrase: 'Otford Village Car Park has 122 spaces', source: 'https://www.sevenoaks.gov.uk/directory_record/2108/otford_village_car_park_tn14_5pq' },
    ],
  },
  'epping-forest': {
    kind: 'district',
    facts: [
      { phrase: 'Cottis Yard multi-storey car park, CM16 4BL', source: 'https://www.eppingforestdc.gov.uk/parking-and-travel/car-parks/' },
      { phrase: 'On-street parking in the Epping Forest district is the responsibility of the North Essex Parking Partnership', source: 'https://www.eppingforestdc.gov.uk/parking-and-travel/car-parks/' },
      { phrase: 'council car parks at Cornmill, Darby Drive and Quaker Lane', source: 'https://www.eppingforestdc.gov.uk/parking-and-travel/car-parks/' },
      { phrase: 'car park gates across the Forest are opened manually by staff', source: 'https://www.cityoflondon.gov.uk/things-to-do/green-spaces/epping-forest/car-parking-at-epping-forest' },
      { phrase: 'roundabout on the B194 at the junction of Abbey View and Crooked Mile', source: 'https://www.english-heritage.org.uk/visit/places/waltham-abbey-gatehouse-and-bridge/directions' },
    ],
  },
  havering: {
    kind: 'borough',
    facts: [
      { phrase: 'Romford Market is open every Wednesday, Friday and Saturday', source: 'https://www.havering.gov.uk/business-havering/romford-market-1' },
      { phrase: "on the opposite side of St Mary's Lane, is the car park for Upminster Park", source: 'https://www.havering.gov.uk/open-spaces/windmill-field' },
      { phrase: 'there is a free car park at the Broxhill Road entrance', source: 'https://www.havering.gov.uk/parks-1/bedfords-park' },
      { phrase: "Car access to Queen's Hospital is through the main entrance on Rom Valley Way", source: 'https://www.bhrhospitals.nhs.uk/queens-hospital' },
      { phrase: 'junction 28 (A12) for the A125, or junction 29 (A127) for the A118', source: 'https://www.bhrhospitals.nhs.uk/queens-hospital' },
    ],
  },
};
const normalise = (text: string) => text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const copy = (area: (typeof areas)[number]) => normalise([area.intro, ...area.faqs.flatMap((faq) => [faq.q, faq.a]), area.safetyTip].join(' '));

describe('L4 pilot area pages', () => {
  it.each(Object.entries(evidence))('%s retains five verified facts absent from other area pages', (slug, { kind, facts }) => {
    const area = areas.find((entry) => entry.slug === slug)!;
    expect(area.kind).toBe(kind);
    expect(area.updatedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(area.updatedOn! >= '2026-11-24').toBe(true);
    expect(area.factChecked?.date).toBe('2026-11-24');
    expect(facts).toHaveLength(5);
    expect(new Set(facts.map((fact) => fact.source)).size).toBeGreaterThanOrEqual(3);
    for (const fact of facts) {
      const phrase = normalise(fact.phrase);
      expect(copy(area), `${slug}: missing ${fact.phrase}`).toContain(phrase);
      expect(areas.filter((peer) => peer.slug !== slug && copy(peer).includes(phrase)).map((peer) => peer.slug), fact.phrase).toEqual([]);
      expect(pageClaims[slug].some((claim) => claim.status === 'checked' && claim.source === fact.source && normalise(claim.claim).includes(phrase.replace(/ cm16 4bl$/, ''))), fact.phrase).toBe(true);
    }
    const objects = pageClaims[slug].filter((claim) => /^https:\/\/www\.openstreetmap\.org\/(way|relation|node)\/\d+$/.test(claim.source));
    expect(new Set(objects.map((claim) => claim.source)).size).toBeGreaterThanOrEqual(8);
    expect(objects.every((claim) => claim.status === 'checked')).toBe(true);
    expect(area.hubSlug).toBeTruthy();
    expect(area.neighbourSlugs.length).toBeGreaterThanOrEqual(2);
    expect(area.m25RangeSlugs!.length).toBeGreaterThanOrEqual(1);
    expect(area.serviceSlugs.length).toBeGreaterThanOrEqual(2);
    expect(areas.find((entry) => entry.slug === area.hubSlug)?.neighbourSlugs).toContain(slug);
    for (const neighbour of area.neighbourSlugs) {
      expect(areas.find((entry) => entry.slug === neighbour)?.neighbourSlugs, `${neighbour} links back to ${slug}`).toContain(slug);
    }
    for (const range of area.m25RangeSlugs!) {
      expect(m25Ranges.find((entry) => entry.slug === range)?.nearbyAreaSlugs, `${range} links back to ${slug}`).toContain(slug);
    }
    for (const service of area.serviceSlugs) {
      expect(services.find((entry) => entry.slug === service)?.relatedAreaSlugs, `${service} links back to ${slug}`).toContain(slug);
    }
  });

  it('the hub links all three pilots and they leave the plain-text list', () => {
    for (const slug of Object.keys(evidence)) expect(site.serviceAreas.find((a) => a.slug === slug)?.gbp, slug).toBe(true);
  });
});
