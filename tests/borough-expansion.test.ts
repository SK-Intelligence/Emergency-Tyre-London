import { describe, expect, it } from 'vitest';
import { areas } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { services } from '@/content/services';
import { pageClaims } from '@/content/factcheck';

// Reviewed primary-source facts, deliberately beyond counting roads or comparing copy similarity.
// Losing any of these removes useful local access detail even if the page still passes Jaccard tests.
const evidence: Record<string, ReadonlyArray<{ phrase: string; source: string }>> = {
  redbridge: [
    { phrase: "Valentines Park is on Cranbrook Road", source: "https://visionrcl.org.uk/parks/valentines-park/" },
    { phrase: "Fairlop Waters Country Park has its visitor address on Forest Road in Barkingside", source: "https://visionrcl.org.uk/parks/fairlop-waters-country-park/" },
    { phrase: "Redbridge Town Hall has no on-site parking", source: "https://www.redbridge.gov.uk/births-deaths-marriages-civil-partnerships-and-citizenship/ceremonies/ceremonies-at-redbridge-town-hall/" },
    { phrase: "Fairlop Waters parking uses RingGo and does not accept cash", source: "https://visionrcl.org.uk/parks/fairlop-waters-country-park/" },
    { phrase: "128–142 High Road, Ilford", source: "https://www.redbridge.gov.uk/births-deaths-marriages-civil-partnerships-and-citizenship/ceremonies/ceremonies-at-redbridge-town-hall/" },
  ],
  hillingdon: [
    { phrase: "The hospital is on Pield Heath Road", source: "https://thh.nhs.uk/getting-here" },
    { phrase: "The NHS warns that parking is limited", source: "https://thh.nhs.uk/getting-here" },
    { phrase: "Willow Lawn and the main lido car park are council operated", source: "https://www.ruisliplidorailway.org/how-to-find-us" },
    { phrase: "The Waters Edge pub car park is separate and for pub customers", source: "https://www.ruisliplidorailway.org/how-to-find-us" },
    { phrase: "Battle of Britain Bunker on Wren Avenue", source: "https://battleofbritainbunker.co.uk/6314-2/" },
  ],
  harrow: [
    { phrase: "Harrow School on the Hill and Harrow High School are different destinations", source: "https://www.harrowschool.org.uk/contact/visitor-information" },
    { phrase: "General visitor parking at the bottom of Garlands Lane, with a steep walk back to High Street", source: "https://www.harrowschool.org.uk/contact/visitor-information" },
    { phrase: "Admissions parking uses Football Lane", source: "https://www.harrowschool.org.uk/contact/visitor-information" },
    { phrase: "Headstone Manor Park has access points on Pinner View, Headstone Lane and Parkside Way", source: "https://www.harrow.gov.uk/museum" },
    { phrase: "Pinner Memorial Park can be approached from Chapel Lane, Marsh Road, West End Avenue or West End Lane", source: "https://www.harrow.gov.uk/environment-parks/pinner-memorial-park" },
  ],
  lambeth: [
    { phrase: "Major match days bring road closures around Kennington and Oval", source: "https://www.kiaoval.com/contact-us/getting-to-the-kia-oval/" },
    { phrase: "The ground offers no general match-day parking", source: "https://www.kiaoval.com/contact-us/getting-to-the-kia-oval/" },
    { phrase: "Brixton Village has its visitor address on Coldharbour Lane", source: "https://brixtonvillage.com/visit/" },
    { phrase: "Brockwell Park is a hilly site with its council address on Norwood Road in Herne Hill", source: "https://www.lambeth.gov.uk/parks/brockwell-park" },
    { phrase: "Alec Stewart Gate is at the Vauxhall end and Hobbs Gate at the Pavilion end", source: "https://www.kiaoval.com/facilities/" },
  ],
  richmond: [
    { phrase: "temporary road closures can affect Rugby Road, Whitton Road and London Road", source: "https://www.richmond.gov.uk/services/parking/cpz/twickenham_events" },
    { phrase: "the Twickenham Event Zone, a one-day controlled parking zone", source: "https://www.richmond.gov.uk/services/parking/cpz/twickenham_events" },
    { phrase: "Car parking in Richmond Park is free of charge", source: "https://www.royalparks.org.uk/visit/parks/richmond-park/faqs" },
    { phrase: "other park roads provide access to the car parks only", source: "https://www.royalparks.org.uk/visit/parks/richmond-park/faqs" },
    { phrase: "Marble Hill has its address on Richmond Road in Twickenham", source: "https://www.english-heritage.org.uk/visit/places/marble-hill/" },
  ],
  'hammersmith-fulham': [
    { phrase: "Hammersmith Bridge is closed to motor traffic", source: "https://www.gov.uk/government/collections/hammersmith-bridge-taskforce" },
    { phrase: "main carriageway open for pedestrians and cyclists", source: "https://www.lbhf.gov.uk/transport-and-roads/hammersmith-bridge" },
    { phrase: "Westfield London parking is split across car parks A, B and C", source: "https://www.westfield.com/en/united-kingdom/london/parking" },
    { phrase: "entrance routes are the West Cross Route and Holland Park roundabout or Wood Lane", source: "https://www.westfield.com/en/united-kingdom/london/parking" },
    { phrase: "Charing Cross Hospital is on Fulham Palace Road", source: "https://www.imperial.nhs.uk/our-locations/charing-cross-hospital" },
  ],
  slough: [
    { phrase: "the hard shoulder has been converted to a traffic lane", source: "https://nationalhighways.co.uk/roads-and-travel/road-projects/south-east/m4-junctions-3-12/" },
    { phrase: "places to stop include retained sections of hard shoulder and junction slip roads", source: "https://nationalhighways.co.uk/roads-and-travel/road-projects/south-east/m4-junctions-3-12/" },
    { phrase: "Slough Ice Arena is on Montem Lane", source: "https://www.everyoneactive.com/centre/slough-ice-arena/" },
    { phrase: "ice arena on-site parking is limited", source: "https://www.everyoneactive.com/centre/slough-ice-arena/" },
    { phrase: "Slough station has its address on Brunel Way", source: "https://www.nationalrail.co.uk/stations/slough/" },
  ],
  spelthorne: [
    { phrase: "two Elmsleigh car parks are accessible from South Street", source: "https://elmsleigh.co.uk/information/parking" },
    { phrase: "the car parks are not managed by the shopping centre", source: "https://elmsleigh.co.uk/information/parking" },
    { phrase: "no lorry parking is permitted in any of its car parks", source: "https://www.spelthorne.gov.uk/page/916/elmsleigh-surface-car-park" },
    { phrase: "Manor Park car park in Shepperton has the postcode TW17 9JT", source: "https://www.spelthorne.gov.uk/page/911/manor-park-car-park" },
    { phrase: "Kempton Park is on Staines Road East in Sunbury on Thames", source: "https://www.thejockeyclub.co.uk/kempton/" },
  ],
};
const normalise = (text: string) => text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const copy = (area: (typeof areas)[number]) => normalise([area.intro, ...area.faqs.flatMap((faq) => [faq.q, faq.a]), area.safetyTip].join(' '));

it('Redbridge gives emergency help priority over contacting the fitter', () => {
  const tip = areas.find((area) => area.slug === 'redbridge')!.safetyTip;
  expect(tip).toContain('If anyone is in immediate danger, call 999 first. Contact us once you are somewhere safe.');
});

describe('approved borough expansion has useful, source-backed local distinctions', () => {
  it.each(Object.entries(evidence))('%s retains five verified facts absent from other area pages', (slug, facts) => {
    const area = areas.find((entry) => entry.slug === slug)!;
    expect(area?.kind).toBe('borough');
    expect(area.updatedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(area.updatedOn! >= '2026-11-16').toBe(true);
    expect(area.factChecked?.date).toBe('2026-11-16');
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
});
