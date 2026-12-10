import { describe, expect, it } from 'vitest';
import { areas } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { services } from '@/content/services';
import { pageClaims } from '@/content/factcheck';
import { grams, jaccard, localPageText, uniqueShare } from '@/lib/content-uniqueness';

// SEO round 3 borough pages (plan .omc/plans/seo-round3-2026-12-08.md, B1–B3). Same evidence standard as
// borough-expansion.test.ts: five reviewed primary-source facts per page from at least 3 sources, each phrase in
// the page copy, on no other area page, and in a 'checked' worksheet claim for the same source. B2 and B3 only
// extend this table.
const evidence: Record<string, { updatedOn: string; facts: ReadonlyArray<{ phrase: string; source: string }> }> = {
  bexley: {
    updatedOn: '2026-12-09',
    facts: [
      { phrase: 'Queen Mary’s Hospital car parks no longer accept cash payments', source: 'https://oxleas.nhs.uk/queen-marys-hospital' },
      { phrase: 'Lesnes Abbey is situated off the B213 Abbey Road', source: 'https://www.lesnesabbeywoods.org/plan-your-visit/directions-contact/' },
      { phrase: 'limited parking on Abbey Road and New Road', source: 'https://www.lesnesabbeywoods.org/plan-your-visit/directions-contact/' },
      { phrase: 'two car parks about 10 minutes walk away, near Abbey Wood station', source: 'https://www.lesnesabbeywoods.org/plan-your-visit/directions-contact/' },
      { phrase: 'Danson Park is on Danson Road in Welling', source: 'https://www.bexley.gov.uk/services/parks-leisure-and-libraries/parks-and-open-spaces/parks-visit-around-borough' },
    ],
  },
  'waltham-forest': {
    updatedOn: '2026-12-09',
    facts: [
      { phrase: 'around 400 parking spaces for patients and visitors across four car parks', source: 'https://www.bartshealth.nhs.uk/whipps-cross/' },
      { phrase: 'car park 3 sits behind the maternity unit, via James Lane', source: 'https://www.bartshealth.nhs.uk/whipps-cross/' },
      { phrase: 'a small pay and display car park on Bedford Road', source: 'https://wmgallery.org.uk/visit/' },
      { phrase: 'car parking available at Lee Valley Ice Centre', source: 'https://www.visitleevalley.org.uk/walthamstow-marshes' },
      { phrase: 'Barn Hoppitt and Bury Road among the car parks for Chingford Plain', source: 'https://www.cityoflondon.gov.uk/things-to-do/green-spaces/epping-forest/where-to-go-in-epping-forest/chingford-plain' },
    ],
  },
  'tower-hamlets': {
    updatedOn: '2026-12-09',
    facts: [
      { phrase: 'The Rotherhithe Tunnel is closed to vehicles more than 2 metres high or wide, and to goods vehicles over 2 tonnes', source: 'https://tfl.gov.uk/modes/driving/rotherhithe-tunnel-restrictions' },
      { phrase: 'there is no public parking at the hospital itself', source: 'https://www.bartshealth.nhs.uk/the-royal-london/' },
      { phrase: 'a one-way system along Stepney Way', source: 'https://www.bartshealth.nhs.uk/the-royal-london/' },
      { phrase: 'Cars are not allowed inside Victoria Park unless they are blue badge holders', source: 'https://www.towerhamlets.gov.uk/lgnl/leisure_and_culture/parks_and_open_spaces/victoria_park/victoria_park.aspx' },
      { phrase: 'one hour free parking spaces for shoppers are marked by sign plates', source: 'https://www.towerhamlets.gov.uk/lgnl/business/markets/markets_in_tower_hamlets.aspx' },
    ],
  },
  lewisham: {
    updatedOn: '2026-12-09',
    facts: [
      { phrase: 'Catford Broadway became a Pedestrian Zone', source: 'https://lewisham.gov.uk/myservices/parking/catford-broadway-exemption-permits' },
      { phrase: 'very limited parking available at University Hospital Lewisham', source: 'https://www.lewishamandgreenwich.nhs.uk/parking' },
      { phrase: 'no onsite parking, other than limited parking for Blue Badge holders', source: 'https://www.horniman.ac.uk/plan-your-visit/' },
      { phrase: 'enter the car park via Beckenham Hill Road', source: 'https://lewisham.gov.uk/inmyarea/openspaces/parks/beckenham-place-park' },
      { phrase: 'the vehicle gates are closed at 9.30pm daily', source: 'https://lewisham.gov.uk/inmyarea/openspaces/parks/beckenham-place-park' },
    ],
  },
  wandsworth: {
    updatedOn: '2026-12-09',
    facts: [
      { phrase: 'accessible via Pump House Lane and Circus Road West', source: 'https://batterseapowerstation.co.uk/getting-here/' },
      { phrase: 'the height restriction for each car park is 2.2 metres', source: 'https://batterseapowerstation.co.uk/getting-here/' },
      { phrase: 'pay-on-exit car park, accessible from Blackshaw Road', source: 'https://www.stgeorges.nhs.uk/patients-and-visitors/during-your-visit/car-parking-charges/' },
      { phrase: 'only staff and disabled badge holders are permitted to park along the hospital’s perimeter road', source: 'https://www.stgeorges.nhs.uk/patients-and-visitors/during-your-visit/car-parking-charges/' },
      { phrase: 'Battersea Park closes at dusk', source: 'https://www.wandsworth.gov.uk/parking/parking-zones/battersea-park-area-parking-zones/' },
    ],
  },
};

/** Minimum share of a round-3 page's 5-word shingles found on no other area or M25 page. */
const MIN_UNIQUE_SHARE = 0.58;
/** Maximum 5-shingle Jaccard between a round-3 page and any other area or M25 page (report text). */
const MAX_PAIR_SH5 = 0.2;

const normalise = (text: string) => text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const copy = (area: (typeof areas)[number]) => normalise([area.intro, ...area.faqs.flatMap((faq) => [faq.q, faq.a]), area.safetyTip].join(' '));

// Re-evaluated against the full current set, so a later batch cannot silently push an earlier page under the bar.
const reportPages = [
  ...areas.map((a) => ({ id: a.slug, text: localPageText(a) })),
  ...m25Ranges.map((r) => ({ id: `m25:${r.slug}`, text: localPageText(r) })),
];

describe('round-3 borough pages', () => {
  it.each(Object.entries(evidence))('%s retains five verified facts absent from other area pages', (slug, { updatedOn, facts }) => {
    const area = areas.find((entry) => entry.slug === slug)!;
    expect(area?.kind).toBe('borough');
    expect(area.updatedOn).toBe(updatedOn);
    expect(area.factChecked?.date).toBe(updatedOn);
    expect(facts).toHaveLength(5);
    expect(new Set(facts.map((fact) => fact.source)).size).toBeGreaterThanOrEqual(3);
    for (const fact of facts) {
      const phrase = normalise(fact.phrase);
      expect(copy(area), `${slug}: missing ${fact.phrase}`).toContain(phrase);
      expect(areas.filter((peer) => peer.slug !== slug && copy(peer).includes(phrase)).map((peer) => peer.slug), fact.phrase).toEqual([]);
      expect(pageClaims[slug].some((claim) => claim.status === 'checked' && claim.source === fact.source && normalise(claim.claim).includes(phrase)), fact.phrase).toBe(true);
    }
    const objects = pageClaims[slug].filter((claim) => /^https:\/\/www\.openstreetmap\.org\/(way|relation|node)\/\d+$/.test(claim.source));
    expect(new Set(objects.map((claim) => claim.source)).size).toBeGreaterThanOrEqual(8);
    expect(objects.every((claim) => claim.status === 'checked')).toBe(true);
    expect(area.hubSlug).toBeTruthy();
    expect(area.neighbourSlugs.length).toBeGreaterThanOrEqual(2);
    expect(area.m25RangeSlugs.length).toBeGreaterThanOrEqual(1);
    expect(area.serviceSlugs.length).toBeGreaterThanOrEqual(2);
    expect(areas.find((entry) => entry.slug === area.hubSlug)?.neighbourSlugs).toContain(slug);
    for (const neighbour of area.neighbourSlugs) {
      expect(areas.find((entry) => entry.slug === neighbour)?.neighbourSlugs, `${neighbour} links back to ${slug}`).toContain(slug);
    }
    for (const range of area.m25RangeSlugs) {
      expect(m25Ranges.find((entry) => entry.slug === range)?.nearbyAreaSlugs, `${range} links back to ${slug}`).toContain(slug);
    }
    for (const service of area.serviceSlugs) {
      expect(services.find((entry) => entry.slug === service)?.relatedAreaSlugs, `${service} links back to ${slug}`).toContain(slug);
    }
  });

  it.each(Object.keys(evidence))(`%s: unique 5-shingle share ≥ ${MIN_UNIQUE_SHARE} against every area and M25 page`, (slug) => {
    expect(uniqueShare(reportPages).get(slug)!.unique).toBeGreaterThanOrEqual(MIN_UNIQUE_SHARE);
  });

  it.each(Object.keys(evidence))(`%s: 5-shingle Jaccard ≤ ${MAX_PAIR_SH5} with every other area and M25 page`, (slug) => {
    const mine = grams(reportPages.find((p) => p.id === slug)!.text, 5);
    const over = reportPages
      .filter((p) => p.id !== slug)
      .map((p) => ({ id: p.id, score: jaccard(mine, grams(p.text, 5)) }))
      .filter((p) => p.score > MAX_PAIR_SH5)
      .map((p) => `${p.id}: ${p.score.toFixed(3)}`);
    expect(over).toEqual([]);
  });

  it('round-3 pages never claim the M25 runs through Bexley', () => {
    const bexley = areas.find((a) => a.slug === 'bexley')!;
    expect(copy(bexley)).not.toContain('m25 runs through');
  });
});

describe('lib/content-uniqueness', () => {
  it('scores shared and unique shingles', () => {
    const shares = uniqueShare([
      { id: 'a', text: 'one two three four five six' },
      { id: 'b', text: 'one two three four five seven' },
      { id: 'c', text: 'eight nine ten eleven twelve' },
    ]);
    expect(shares.get('a')).toEqual({ n: 2, template: 0.5, unique: 0.5 });
    expect(shares.get('c')).toEqual({ n: 1, template: 0, unique: 1 });
    expect(jaccard(grams('a b c', 3), grams('a b c', 3))).toBe(1);
  });
});
