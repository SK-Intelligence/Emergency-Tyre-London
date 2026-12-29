import { describe, expect, it } from 'vitest';
import { areas } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { services } from '@/content/services';
import { pageClaims } from '@/content/factcheck';
import { claim } from '@/lib/claims';
import { site } from '@/lib/config';
import { grams, jaccard, localPageText, uniqueShare } from '@/lib/content-uniqueness';

// SEO round 3, surrounding towns batches S1, S2 and S3 (.omc/research/surrounding-towns-2026-12-13.md). Same evidence standard as
// borough-round3.test.ts: five reviewed primary-source facts per page from at least 3 sources, each phrase in the page
// copy, on no other area page, and in a 'checked' worksheet claim for the same source. Later S batches extend this table.
const evidence: Record<string, { updatedOn: string; facts: ReadonlyArray<{ phrase: string; source: string }> }> = {
  'reigate-and-banstead': {
    updatedOn: '2026-12-13',
    facts: [
      { phrase: 'park in the visitors/public car park which is located along Canada Avenue', source: 'https://www.surreyandsussex.nhs.uk/find-contact-us/travelling-our-sites/parking-our-sites' },
      { phrase: 'due to the layout of Three Arch Road', source: 'https://www.surreyandsussex.nhs.uk/latest-news/new-road-opening-improves-access-east-surrey-hospital' },
      { phrase: '357 spaces', source: 'https://www.reigate-banstead.gov.uk/info/20343/council_car_parks/475/reigate_car_parks' },
      { phrase: 'the Town Hall and London Road car parks are weekends only', source: 'https://www.reigate-banstead.gov.uk/info/20343/council_car_parks/475/reigate_car_parks' },
      { phrase: 'minutes from J8 of M25, taking the A217 north towards Sutton', source: 'https://surreycc.gov.uk/culture-and-leisure/countryside/what-can-you-do/walking/long-walks/north-downs-way/colley-hill' },
    ],
  },
  'windsor-and-maidenhead': {
    updatedOn: '2026-12-13',
    facts: [
      { phrase: 'multi-storey car park with 206 spaces', source: 'https://www.rbwm.gov.uk/transport-and-streets/parking/car-parks-and-park-and-ride/car-park/victoria-street' },
      { phrase: 'entered from St Cloud Way (A4) only', source: 'https://www.rbwm.gov.uk/transport-and-streets/parking/car-parks-and-park-and-ride/car-park/hines-meadow' },
      { phrase: '503 spaces over 10 levels', source: 'https://www.rbwm.gov.uk/transport-and-streets/parking/car-parks-and-park-and-ride/car-park/vicus-way' },
      { phrase: 'some sat nav systems may incorrectly direct you into a residential street', source: 'https://www.legoland.co.uk/planning-your-visit/getting-here/' },
      { phrase: 'at weekends and during events, these car parks may be closed', source: 'https://www.windsorgreatpark.co.uk/explore/home-park-public/the-park/' },
    ],
  },
  gravesham: {
    updatedOn: '2026-12-13',
    facts: [
      { phrase: 'Parrock Street ANPR car park has 569 spaces', source: 'https://www.gravesham.gov.uk/directory-record/68/parrock-street-car-park' },
      { phrase: 'just off the A2 at the Gravesend (A227) junction', source: 'https://cyclopark.com/plan-your-visit/' },
      { phrase: 'pay on exit, ANPR, barrierless system', source: 'https://cyclopark.com/plan-your-visit/' },
      { phrase: 'height restriction for Shorne Woods Country Park is 2m', source: 'https://www.kent.gov.uk/leisure-and-community/kent-country-parks/find-a-kent-country-park/shorne-woods-country-park/location-and-opening-times-for-shorne-woods-country-park/parking-at-shorne-woods-country-park' },
      { phrase: 'locks the car park daily at dusk', source: 'https://www.kent.gov.uk/leisure-and-community/kent-country-parks/find-a-kent-country-park/shorne-woods-country-park/location-and-opening-times-for-shorne-woods-country-park/parking-at-shorne-woods-country-park' },
    ],
  },
  tandridge: {
    updatedOn: '2026-12-13',
    facts: [
      { phrase: 'no vehicles over two metres in height (including any load)', source: 'https://www.tandridge.gov.uk/Parking-streets-and-transport/Parking/Car-parks' },
      { phrase: 'an automatic number plate recognition barrier car park', source: 'https://www.tandridge.gov.uk/Parking-streets-and-transport/Parking/Car-parks' },
      { phrase: 'is at the junction of the A22 and A25', source: 'https://surreycc.gov.uk/culture-and-leisure/countryside/what-can-you-do/walking/self-guided/east-surrey/godstone' },
      { phrase: 'by the pond at Godstone Green, opposite the White Hart pub', source: 'https://surreycc.gov.uk/culture-and-leisure/countryside/what-can-you-do/walking/self-guided/east-surrey/godstone' },
      { phrase: 'use the postcode RH7 6PQ', source: 'https://www.lingfieldpark.co.uk/contact-us/how-to-find-us/' },
    ],
  },
  'beaconsfield-gerrards-cross': {
    updatedOn: '2026-12-13',
    facts: [
      { phrase: 'four miles north of the M25', source: 'https://extraservices.co.uk/locations/beaconsfield-services-m40-j2-m25/' },
      { phrase: 'free for the first 3 hours', source: 'https://extraservices.co.uk/locations/beaconsfield-services-m40-j2-m25/' },
      { phrase: 'Station Road car park has 114 standard parking spaces', source: 'https://www.buckinghamshire.gov.uk/parking-roads-and-transport/parking/find-a-council-car-park/station-road-car-park/' },
      { phrase: 'Penncroft car park on Burkes Road has 98 standard parking spaces', source: 'https://www.buckinghamshire.gov.uk/parking-roads-and-transport/parking/find-a-council-car-park/penncroft-car-park' },
      { phrase: 'multi-storey on Penn Road has a maximum entrance height of 2.10m', source: 'https://www.apcoa.co.uk/find-parking/locations/beaconsfield/beaconsfield-station-beaconsfield' },
    ],
  },
  guildford: {
    updatedOn: '2026-12-14',
    facts: [
      { phrase: 'York Road multi-storey, on Denmark Road, has 595 spaces', source: 'https://www.guildford.gov.uk/article/25265/York-Road-MSCP' },
      { phrase: 'Castle multi-storey on Sydenham Road has 342 spaces', source: 'https://www.guildford.gov.uk/article/25261/Castle-MSCP' },
      { phrase: 'onto the new bridge and over the A3 to the existing RHS Wisley entrance', source: 'https://www.rhs.org.uk/gardens/wisley/plan-your-visit/how-to-get-to-wisley' },
      { phrase: 'on-site parking is very limited', source: 'https://www.royalsurrey.nhs.uk/getting-here/' },
      { phrase: 'the post code will take you to the rear of the hospital on sat navs', source: 'https://www.royalsurrey.nhs.uk/getting-here/' },
    ],
  },
  dacorum: {
    updatedOn: '2026-12-14',
    facts: [
      { phrase: 'outside the level 3 and level 1 Verulam wing entrance', source: 'https://www.westhertshospitals.nhs.uk/our-hospitals/hemel-hempstead-hospital' },
      { phrase: 'located on level 3, Verulam Wing, to the side of the entrance', source: 'https://www.westhertshospitals.nhs.uk/our-hospitals/hemel-hempstead-hospital' },
      { phrase: 'Water Gardens (North) upper deck only', source: 'https://www.dacorum.gov.uk/home/community-living/parking-and-travel' },
      { phrase: '15 disabled bays', source: 'https://www.dacorum.gov.uk/home/community-living/parking-and-travel/parking-for-people-with-disabilities/disabled-parking-bays' },
      { phrase: 'safer and more accessible journeys for those walking, wheeling and cycling', source: 'https://www.hertfordshire.gov.uk/about-the-council/news/news-archive/boundary-way-roundabout-officially-named-dutch-roundabout-during-opening-event' },
    ],
  },
  dartford: {
    updatedOn: '2026-12-14',
    facts: [
      { phrase: 'there are 13,000 car parking spaces, all of which are extra wide', source: 'https://www.bluewater.co.uk/en/plan-my-visit/parking' },
      { phrase: 'car parking spaces at Darent Valley Hospital are limited', source: 'https://www.dgt.nhs.uk/visiting' },
      { phrase: 'the bays by the main entrance are for picking up or dropping off passengers only', source: 'https://www.dgt.nhs.uk/visiting' },
      { phrase: 'free of charge all day, everyday', source: 'https://www.bluewater.co.uk/en/plan-my-visit/parking' },
      { phrase: 'Crossways Boulevard in Greenhithe takes the A206', source: 'https://www.openstreetmap.org/way/4244318' },
    ],
  },
  'st-albans': {
    updatedOn: '2026-12-14',
    facts: [
      { phrase: 'barrier-controlled car parks in St Albans City Centre', source: 'https://www.stalbans.gov.uk/car-park-permit-season-ticket' },
      { phrase: 'operate daily between 8:00am and 6:00pm', source: 'https://www.stalbans.gov.uk/car-parks-and-street-pay-and-display' },
      { phrase: 'Verulamium is a short stay car park on St Michaels Street with 150 spaces', source: 'https://www.stalbans.gov.uk/car-parks-and-street-pay-and-display' },
      { phrase: 'drop off area located outside the main Gloucester building entrance', source: 'https://www.westhertshospitals.nhs.uk/our-hospitals/st-albans-city-hospital' },
      { phrase: 'visitor parking is not available at St Albans Cathedral', source: 'https://www.stalbanscathedral.org/Pages/FAQs/Category/plan-your-visit' },
    ],
  },
  runnymede: {
    updatedOn: '2026-12-14',
    facts: [
      { phrase: 'Chertsey Meads A car park on Mead Lane', source: 'https://www.runnymede.gov.uk/directory-record/8/chertsey-meads-a-car-park' },
      { phrase: '75 marked bays', source: 'https://www.runnymede.gov.uk/directory-record/12/hummer-road-car-park-egham' },
      { phrase: 'NHS concessions do not apply in this car park', source: 'https://www.runnymede.gov.uk/directory-record/42/woodland-car-park-st-peter-s-hospital-chertsey' },
      { phrase: 'all patient car parks are now ANPR', source: 'https://www.ashfordstpeters.nhs.uk/car-parking' },
      { phrase: 'some Sat Navs aren’t so savvy and may lead you to Norlands Lane', source: 'https://www.thorpepark.com/plan-your-visit/before-you-visit/directions/' },
    ],
  },
  'welwyn-hatfield': {
    updatedOn: '2026-12-15',
    facts: [
      { phrase: 'Campus West car park in Welwyn Garden City has 433 spaces with a height restriction of 2.3m', source: 'https://www.welhat.gov.uk/directory-record/6/campus-west-car-park' },
      { phrase: 'The Common multi-storey in Hatfield has 420 spaces', source: 'https://www.welhat.gov.uk/directory-record/13/the-common-multi-storey-car-park' },
      { phrase: '20-minute drop-off zone outside the Urgent Care Centre and Howlands Clinic entrances', source: 'https://www.enherts-tr.nhs.uk/hospitals/new-qeii-hospital/car-parking/' },
      { phrase: 'main public car park is accessed from Howlands', source: 'https://www.enherts-tr.nhs.uk/hospitals/new-qeii-hospital/directions/' },
      { phrase: 'if your Sat Nav tries to take you through Old Hatfield', source: 'https://hatfield-house.co.uk/your-visit/how-to-find-us/' },
    ],
  },
  elmbridge: {
    updatedOn: '2026-12-15',
    facts: [
      { phrase: 'enter ‘Portsmouth Road’ rather than the Sandown Park postcode', source: 'https://www.thejockeyclub.co.uk/sandown/visitor-info/transport-options/' },
      { phrase: 'the course will be shut for approximately 10 minutes before and after each race', source: 'https://www.thejockeyclub.co.uk/sandown/visitor-info/transport-options/' },
      { phrase: 'on the east side of the A307 Portsmouth Road', source: 'https://www.nationaltrust.org.uk/visit/surrey/claremont-landscape-garden' },
      { phrase: 'car parks are locked at closing time', source: 'https://www.nationaltrust.org.uk/visit/surrey/claremont-landscape-garden' },
      { phrase: 'the entrance to the car park has a barrier preventing access to high vehicles', source: 'https://www.painshill.co.uk/visit-us/getting-to-painshill/' },
    ],
  },
  hertsmere: {
    updatedOn: '2026-12-15',
    facts: [
      { phrase: 'Max. 2.00m', source: 'https://www.apcoa.co.uk/parking-in/elstree/elstree-station' },
      { phrase: 'accessible 24-hours a day apart from Furzehill Road car park, Borehamwood, which is locked overnight', source: 'https://www.hertsmere.gov.uk/transport-streets-and-parking/parking-in-hertsmere/about-our-car-parks' },
      { phrase: 'Civic Offices car park on Elstree Way has 391 spaces', source: 'https://hertsmere.gov.uk/transport-streets-and-parking/parking-in-hertsmere/car-parks/civic-offices' },
      { phrase: '122 spaces and 4x DC Fast charging points', source: 'https://www.hertsmere.gov.uk/transport-streets-and-parking/parking-in-hertsmere/car-parks/manor-road' },
      { phrase: 'some Sat Navs may lead you to other roads', source: 'https://aldenhamcountrypark.co.uk/plan-your-visit/directions' },
    ],
  },
  thurrock: {
    updatedOn: '2026-12-15',
    facts: [
      { phrase: 'off-street car parks are all pay-and-display and open 24 hours a day', source: 'https://www.thurrock.gov.uk/car-parks' },
      { phrase: 'machines no longer accept or contain cash', source: 'https://www.thurrock.gov.uk/car-parks' },
      { phrase: 'opposite Grays rail station main entrance', source: 'https://www.thurrock.gov.uk/car-parks' },
      { phrase: 'further parking available adjacent to World’s End Pub', source: 'https://www.english-heritage.org.uk/visit/places/tilbury-fort/directions' },
      { phrase: 'location number 809101', source: 'https://www.rspb.org.uk/days-out/reserves/rainham-marshes/facilities' },
    ],
  },
  'epsom-and-ewell': {
    updatedOn: '2026-12-15',
    facts: [
      { phrase: 'Hook Road car park is closed and locked at 11pm Monday-Friday, 8pm on a Saturday and 5pm on a Sunday', source: 'https://www.epsom-ewell.gov.uk/node/56' },
      { phrase: 'Ashley Centre or Depot Road car park located at each end of town', source: 'https://www.epsom-ewell.gov.uk/node/56' },
      { phrase: 'two car parks located close to the centre of Ewell', source: 'https://www.epsom-ewell.gov.uk/node/56' },
      { phrase: 'parking on site is very limited for visitors', source: 'https://epsom-sthelier.nhs.uk/patient-and-visitor-parking' },
      { phrase: 'two Polar fast charge points in operation in the main car park', source: 'https://www.thejockeyclub.co.uk/epsom/visitor-info/transport-options/' },
    ],
  },
};

/** Minimum share of a page's 5-word shingles found on no other area or M25 page. */
const MIN_UNIQUE_SHARE = 0.58;
/** Maximum 5-shingle Jaccard between a page and any other area or M25 page (report text). */
const MAX_PAIR_SH5 = 0.2;
/** Maximum word-trigram Jaccard between a page's FAQs and any other area or M25 page's FAQs. */
const MAX_FAQ_TRI = 0.25;
/** Surrounding towns with a page that are not on the Google Business Profile list: no serviceAreas row, plain areaServed. */
const NOT_GBP = new Set(['st-albans', 'elmbridge', 'epsom-and-ewell']);

const normalise = (text: string) => text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const copy = (area: (typeof areas)[number]) => normalise([area.intro, ...area.faqs.flatMap((faq) => [faq.q, faq.a]), area.safetyTip].join(' '));
const faqText = (p: { faqs: ReadonlyArray<{ q: string; a: string }> }) => p.faqs.flatMap((f) => [f.q, f.a]).join(' ');

// Re-evaluated against the full current set, so a later batch cannot silently push an earlier page under the bar.
const reportPages = [
  ...areas.map((a) => ({ id: a.slug, text: localPageText(a), faq: faqText(a) })),
  ...m25Ranges.map((r) => ({ id: `m25:${r.slug}`, text: localPageText(r), faq: faqText(r) })),
];

describe('surrounding-town pages (S1, S2, S3)', () => {
  it.each(Object.entries(evidence))('%s retains five verified facts absent from other area pages', (slug, { updatedOn, facts }) => {
    const area = areas.find((entry) => entry.slug === slug)!;
    expect(area?.kind).toBe('district');
    expect(area.outsideLondon).toBe(true);
    expect(area.updatedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(area.updatedOn! >= updatedOn).toBe(true);
    expect(area.factChecked?.date).toBe(updatedOn);
    expect(facts).toHaveLength(5);
    expect(new Set(facts.map((fact) => fact.source)).size).toBeGreaterThanOrEqual(3);
    for (const fact of facts) {
      const phrase = normalise(fact.phrase);
      expect(copy(area), `${slug}: missing ${fact.phrase}`).toContain(phrase);
      expect(areas.filter((peer) => peer.slug !== slug && copy(peer).includes(phrase)).map((peer) => peer.slug), fact.phrase).toEqual([]);
      expect(pageClaims[slug].some((c) => c.status === 'checked' && c.source === fact.source && normalise(c.claim).includes(phrase)), fact.phrase).toBe(true);
    }
    const objects = pageClaims[slug].filter((c) => /^https:\/\/www\.openstreetmap\.org\/(way|relation|node)\/\d+$/.test(c.source));
    expect(new Set(objects.map((c) => c.source)).size).toBeGreaterThanOrEqual(8);
    expect(objects.every((c) => c.status === 'checked')).toBe(true);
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

  it.each(Object.keys(evidence))('%s: the town arrival time, never the London one, and the GBP area (if any) now links to the page', (slug) => {
    const area = areas.find((entry) => entry.slug === slug)!;
    expect(area.etaText).toBe(claim('townArrival', 'area'));
    expect(area.etaText).not.toContain(claim('londonArrival', 'area'));
    if (NOT_GBP.has(slug)) expect(site.serviceAreas.filter((a) => a.slug === slug || a.name === area.name)).toEqual([]);
    else expect(site.serviceAreas.filter((a) => a.slug === slug && a.gbp && a.kind === 'district')).toHaveLength(1);
  });

  it.each(Object.keys(evidence))('%s: title is at most 60 characters once & is encoded', (slug) => {
    expect(areas.find((entry) => entry.slug === slug)!.title.replace(/&/g, '&amp;').length).toBeLessThanOrEqual(60);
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

  it.each(Object.keys(evidence))(`%s: FAQ trigram Jaccard ≤ ${MAX_FAQ_TRI} with every other area and M25 page`, (slug) => {
    const mine = grams(reportPages.find((p) => p.id === slug)!.faq, 3);
    const over = reportPages
      .filter((p) => p.id !== slug)
      .map((p) => ({ id: p.id, score: jaccard(mine, grams(p.faq, 3)) }))
      .filter((p) => p.score > MAX_FAQ_TRI)
      .map((p) => `${p.id}: ${p.score.toFixed(3)}`);
    expect(over).toEqual([]);
  });
});
