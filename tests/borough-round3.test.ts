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
  haringey: {
    updatedOn: '2026-12-10',
    facts: [
      { phrase: 'removed the gyratory system around Tottenham Hale and returned it to two-way traffic', source: 'https://tfl.gov.uk/info-for/media/press-releases/2014/november/tottenham-hale-improvement-works-complete' },
      { phrase: 'a 20 mph speed limit along Broad Lane', source: 'https://tfl.gov.uk/info-for/media/press-releases/2014/november/tottenham-hale-improvement-works-complete' },
      { phrase: 'no entry and no right turn cameras at Station Road and Watermead Way', source: 'https://haringey.gov.uk/parking/parking-moving-traffic-enforcement/cctv-parking-traffic-locations' },
      { phrase: 'bus stop camera on Fortis Green Road outside the Everyman Cinema', source: 'https://haringey.gov.uk/parking/parking-moving-traffic-enforcement/cctv-parking-traffic-locations' },
      { phrase: 'From 8am on event days, Worcester Avenue will close', source: 'https://haringey.gov.uk/parking/where-you-can-park-haringey/tottenham-hotspur-stadium-event-day-parking-restrictions' },
    ],
  },
  'barking-and-dagenham': {
    updatedOn: '2026-12-10',
    facts: [
      { phrase: 'two notorious bottlenecks at the Lodge Avenue and Renwick Road junctions', source: 'https://www.lbbd.gov.uk/sites/default/files/2022-08/A13-Riverside-Tunnel-Road-to-Regeneration-booklet.pdf' },
      { phrase: 'Healthy Active Travel Corridor linking Barking Riverside and the station', source: 'https://www.lbbd.gov.uk/sites/default/files/2025-10/10640%20-%20Statement%20of%20Reason.pdf' },
      { phrase: 'height restriction of 2.05m (6ft 9in)', source: 'https://www.lbbd.gov.uk/parking/parking-area/where-you-can-park' },
      { phrase: 'initial 1 hour parking without charge', source: 'https://www.lbbd.gov.uk/parking/parking-area/where-you-can-park' },
      { phrase: 'left turn only restriction for vehicles exiting Foxlands Road onto Rainham Road South', source: 'https://www.lbbd.gov.uk/parking/parking-area/new-and-proposed-traffic-and-parking-schemes' },
    ],
  },
  merton: {
    updatedOn: '2026-12-10',
    facts: [
      { phrase: 'Cherry Red Records stadium is situated off Plough Lane in Merton', source: 'https://www.wandsworth.gov.uk/parking/parking-zones/afc-wimbledon-stadium-event-day-restrictions/' },
      { phrase: 'event zone restrictions apply between 1 and 8.30pm on match days', source: 'https://www.wandsworth.gov.uk/parking/parking-zones/afc-wimbledon-stadium-event-day-restrictions/' },
      { phrase: 'next to Sainsbury’s, London Road', source: 'https://www.merton.gov.uk/streets-parking-transport/parking/find-car-park/peel-lower' },
      { phrase: 'at the rear of Merton College, London Road', source: 'https://www.merton.gov.uk/streets-parking-transport/parking/find-car-park/morden-park' },
      { phrase: 'parking restrictions throughout Wimbledon Village, Wimbledon Park and parts of Wimbledon town centre', source: 'https://www.merton.gov.uk/streets-parking-transport/parking-restrictions-wimbledon-championships' },
    ],
  },
  sutton: {
    updatedOn: '2026-12-10',
    facts: [
      { phrase: 'maximum height of 6ft 6in (1.98 m)', source: 'https://www.sutton.gov.uk/streets-transport-and-parking/parking/car-parks/times-square-multi-storey' },
      { phrase: 'take a ticket at the barrier when you enter the car park', source: 'https://www.epsom-sthelier.nhs.uk/patient-and-visitor-parking' },
      { phrase: 'Blue Badge bays outside A&E are time-restricted to 3 hours', source: 'https://www.epsom-sthelier.nhs.uk/patient-and-visitor-parking' },
      { phrase: 'replaced the Beddington landfill site', source: 'https://www.sutton.gov.uk/waste-and-recycling/what-happens-your-recycling-and-waste/beddington-energy-recovery-facility' },
      { phrase: 'treating waste from households in Sutton since 2018', source: 'https://www.sutton.gov.uk/waste-and-recycling/what-happens-your-recycling-and-waste/beddington-energy-recovery-facility' },
    ],
  },
  westminster: {
    updatedOn: '2026-12-10',
    facts: [
      { phrase: 'between Orchard Street and Great Portland Street is now closed to private motorised vehicles, buses, taxis', source: 'https://www.london.gov.uk/mayor-london-marks-momentous-new-era-for-oxford-street-as-it-goes-traffic-free' },
      { phrase: 'roads open north and south across this stretch operate as usual', source: 'https://www.london.gov.uk/mayor-london-marks-momentous-new-era-for-oxford-street-as-it-goes-traffic-free' },
      { phrase: 'resident bays are for the relevant resident permit holders only from 8.30am to 6.30pm', source: 'https://www.westminster.gov.uk/parking/parking-tickets-and-enforcements/parking-near-lords-cricket-ground' },
      { phrase: '2 hour maximum stay in Pay to Park bays in St John’s Wood High Street', source: 'https://www.westminster.gov.uk/parking/parking-tickets-and-enforcements/parking-near-lords-cricket-ground' },
      { phrase: 'from Wood Lane flyover to the west side of Marylebone flyover', source: 'https://tfl.gov.uk/corporate/improvements-and-projects/a40-westway' },
    ],
  },
  southwark: {
    updatedOn: '2026-12-12',
    facts: [
      { phrase: '3 hour maximum stay period', source: 'https://www.surreyquays.co.uk/faqs' },
      { phrase: 'only enter the car park from Crosby Row', source: 'https://www.guysandstthomas.nhs.uk/visiting-us/parking-guys-hospital' },
      { phrase: 'a private car park at the junction of Snowsfields and Kipling Street', source: 'https://www.guysandstthomas.nhs.uk/visiting-us/parking-guys-hospital' },
      { phrase: 'there is no general public car parking at the hospital', source: 'https://www.kch.nhs.uk/patients-and-visitors/getting-to-kings/' },
      { phrase: 'Dulwich Park’s gates open daily at 7.30am', source: 'https://www.southwark.gov.uk/culture-and-sport/parks-and-open-spaces/find-park/dulwich-park' },
    ],
  },
  hackney: {
    updatedOn: '2026-12-12',
    facts: [
      { phrase: 'Cyclists, emergency vehicles and waste vehicles can drive through the filters', source: 'https://www.hackney.gov.uk/parking-streets-and-transport/sustainable-transport-and-parking/low-traffic-neighbourhoods/low-traffic-neighbourhoods-overview' },
      { phrase: 'does not offer general exemptions to drive through filters', source: 'https://www.hackney.gov.uk/parking-streets-and-transport/sustainable-transport-and-parking/low-traffic-neighbourhoods/low-traffic-neighbourhoods-overview' },
      { phrase: 'the maximum headroom is 2.1 metres', source: 'https://www.hackney.gov.uk/parking-streets-and-transport/where-park/council-car-parks' },
      { phrase: 'collect it the next day when the car park opens', source: 'https://www.hackney.gov.uk/parking-streets-and-transport/where-park/council-car-parks' },
      { phrase: 'segregated cycle lanes and dedicated signals for people cycling', source: 'https://tfl.gov.uk/info-for/media/press-releases/2023/march/construction-work-to-start-on-major-transformation-of-lea-bridge-roundabout' },
    ],
  },
  'kensington-and-chelsea': {
    updatedOn: '2026-12-12',
    facts: [
      { phrase: 'three-tonne weight restriction on Albert Bridge', source: 'https://www.rbkc.gov.uk/newsroom/enforcing-weight-restriction-protect-albert-bridge-future' },
      { phrase: 'accessed via Nightingale Place', source: 'https://www.chelwest.nhs.uk/your-visit/getting-here/chelsea-and-westminster-hospital' },
      { phrase: 'height restriction of 1.9m', source: 'https://www.chelwest.nhs.uk/your-visit/getting-here/chelsea-and-westminster-hospital' },
      { phrase: 'Maps often direct vehicles to the Central Gates on Cromwell Road which are now closed', source: 'https://www.nhm.ac.uk/visit/getting-here.html' },
      { phrase: 'close Portobello Road to vehicle access during market hours', source: 'https://www.rbkc.gov.uk/planning-and-building-control/amazing-spaces/strengthening-portobello-road' },
    ],
  },
  islington: {
    updatedOn: '2026-12-12',
    facts: [
      { phrase: 'remove the intimidating 1960s roundabout and replace it with two-way roads', source: 'https://tfl.gov.uk/info-for/media/press-releases/2019/october/major-work-to-transform-highbury-corner-is-complete' },
      { phrase: 'two-way operation for the first time in 60 years', source: 'https://tfl.gov.uk/info-for/media/press-releases/2019/october/major-work-to-transform-highbury-corner-is-complete' },
      { phrase: 'Parking is allowed between 6pm and 8am Mondays to Fridays and all day at the weekends', source: 'https://www.whittington.nhs.uk/default.asp?c=7027' },
      { phrase: 'use the entrance on Highgate Hill if you are dropping someone off to go to the emergency department', source: 'https://www.whittington.nhs.uk/default.asp?c=11998' },
      { phrase: 'parking bays on Drayton Park, between Benwell Road and Bryantwood Road', source: 'https://www.islington.gov.uk/parking/parking-restrictions/emirates-stadium-restrictions' },
    ],
  },
  camden: {
    updatedOn: '2026-12-12',
    facts: [
      { phrase: 'between the Britannia Junction and the junction with Jamestown Road and Hawley Crescent', source: 'https://news.camden.gov.uk/pedestrianisation-of-camden-high-street-to-be-made-permanent/' },
      { phrase: 'buses towards Chalk Farm now travel along Kentish Town Road and then Hawley Crescent', source: 'https://news.camden.gov.uk/pedestrianisation-of-camden-high-street-to-be-made-permanent/' },
      { phrase: '20mph speed limits on its roads in Camden', source: 'https://tfl.gov.uk/info-for/media/press-releases/2023/march/roads-across-london-to-be-made-safer-with-28km-of-new-20mph-speed-limits-on-tfl-roads' },
      { phrase: 'fit within a marked bay (4.6m x 2.3m)', source: 'https://www.english-heritage.org.uk/visit/places/kenwood/plan-your-visit/directions/' },
      { phrase: 'Parking is only available within opening hours', source: 'https://www.english-heritage.org.uk/visit/places/kenwood/plan-your-visit/directions/' },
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
    // Central boroughs follow central-london (no M25 range reasonably near): plan B lanes.
    if (area.hubSlug !== 'central-london') expect(area.m25RangeSlugs!.length).toBeGreaterThanOrEqual(1);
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
