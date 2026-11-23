import { describe, expect, it } from 'vitest';
import { breadcrumbJsonLd, faqJsonLd, jsonLdString, priceRange, type SchemaFacts, serviceName, serviceType, siteJsonLd } from '@/lib/jsonld';
import { PLACEHOLDER_PHONE, site } from '@/lib/config';
import { pricesPage } from '@/content/pages';
import { services } from '@/content/services';

/** The business node of the site @graph. */
const biz = (g = siteJsonLd() as any) => g['@graph'].find((n: any) => n['@type'] === 'TireShop');

describe('jsonld', () => {
  it('site schema is TireShop only, with no rating, address, postcode or geo', () => {
    const s = JSON.stringify(siteJsonLd());
    expect(s).toContain('"TireShop"');
    expect(s).not.toMatch(/EmergencyService|AutoRepair/);
    expect(s).not.toMatch(/aggregateRating|AggregateRating|"address"|"review"|"geo"|postalCode|PostalAddress/);
    expect(s).not.toMatch(/Wills Crescent|TW3/);
    expect(s).toContain('"opens":"00:00"');
  });
  it('escapes < so a script tag cannot be broken out of', () => {
    const out = jsonLdString({ a: '</script><script>alert(1)</script>' });
    expect(out).not.toContain('<');
    expect(JSON.parse(out).a).toBe('</script><script>alert(1)</script>');
  });
  it('breadcrumbs and FAQ are well-formed', () => {
    const b = breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Prices', path: '/prices' }]) as any;
    expect(b.itemListElement.map((i: any) => i.position)).toEqual([1, 2]);
    const f = faqJsonLd([{ q: 'Q?', a: 'A.' }]) as any;
    expect(f['@type']).toBe('FAQPage');
    expect(f.mainEntity[0].acceptedAnswer.text).toBe('A.');
  });
});

describe('site schema hasOfferCatalog (AC6)', () => {
  it('lists one Service per services page with name, url, serviceType and no prices', () => {
    const cat = biz().hasOfferCatalog;
    expect(cat['@type']).toBe('OfferCatalog');
    expect(cat.itemListElement).toHaveLength(services.length);
    cat.itemListElement.forEach((offer: any, i: number) => {
      expect(offer['@type']).toBe('Offer');
      const svc = offer.itemOffered;
      expect(svc['@type']).toBe('Service');
      expect(svc.name).toBe(serviceName(services[i].title));
      expect(svc.name).not.toContain('|');
      expect(svc.serviceType).toBeTruthy();
      expect(svc.serviceType).not.toMatch(/London/);
      expect(svc.url).toMatch(new RegExp(`^https?://[^/]+/services/${services[i].slug}$`));
    });
    expect(JSON.stringify(cat)).not.toMatch(/"price|priceSpecification|priceCurrency/);
  });
  it('serviceName drops the title suffix', () => {
    expect(serviceName('Mobile Puncture Repair London | BS AU 159, 24/7')).toBe('Mobile Puncture Repair London');
  });
  it('serviceType drops the place', () => {
    expect(serviceType('Mobile Puncture Repair London | BS AU 159, 24/7')).toBe('Mobile Puncture Repair');
    expect(serviceType('24/7 Emergency Tyre Fitting London | Night & Day')).toBe('24/7 Emergency Tyre Fitting');
    expect(serviceType('M25 & Motorway Tyre Call-Out | Emergency 24/7')).toBe('M25 & Motorway Tyre Call-Out');
  });
});

describe('jsonld shapes (content pages)', () => {
  it('site schema: areaServed, 24/7 hours, no address/aggregateRating', () => {
    const s = biz();
    expect(s['@type']).toBe('TireShop');
    expect(s.areaServed.length).toBeGreaterThan(0);
    expect(s.openingHoursSpecification.dayOfWeek).toHaveLength(7);
    expect(s.address).toBeUndefined();
    expect(s.geo).toBeUndefined();
    expect(s.aggregateRating).toBeUndefined();
  });
  it('areaServed: all 20 GBP areas; boroughs/districts are AdministrativeArea, corridors and informal regions are Place', () => {
    const nodes = biz().areaServed as any[];
    const byName = new Map(nodes.map((n) => [n.name, n]));
    const gbp = site.serviceAreas.filter((a) => a.gbp).map((a) => a.name);
    expect(gbp).toEqual([
      'Sevenoaks', 'Epping Forest', 'Havering', 'Hillingdon', 'Reigate and Banstead', 'Tandridge', 'Windsor and Maidenhead',
      'South Bucks', 'Gravesham', 'Hounslow', 'Dartford', 'Barnet', 'Runnymede', 'Enfield', 'Bromley', 'Guildford',
      'Welwyn Hatfield', 'Thurrock', 'Dacorum', 'Hertsmere',
    ]);
    for (const name of gbp) expect(byName.get(name)?.['@type'], name).toBe('AdministrativeArea');
    for (const name of ['M25', 'A406 North Circular', 'Central London', 'North London', 'South London', 'East London', 'West London']) expect(byName.get(name)?.['@type'], name).toBe('Place');
    for (const name of ['Greater London', 'Slough', 'Spelthorne']) expect(byName.get(name)?.['@type'], name).toBe('AdministrativeArea');
    expect(byName.get('Hounslow').sameAs).toBe('https://www.wikidata.org/wiki/Q214162');
    expect(byName.get('South Bucks').sameAs).toBeUndefined();
    expect(byName.get('Greater London').sameAs).toBe('https://www.wikidata.org/wiki/Q23306');
    expect(nodes).toHaveLength(site.serviceAreas.length);
    expect(byName.get('M25').sameAs).toBeUndefined();
    for (const n of nodes) if (n.sameAs) expect(n.sameAs).toMatch(/^https:\/\/www\.wikidata\.org\/wiki\/Q\d+$/);
  });
  it('contactPoint: config telephone, GB, English, 24/7', () => {
    expect(biz().contactPoint).toEqual({
      '@type': 'ContactPoint',
      telephone: site.phone.e164,
      contactType: 'customer service',
      areaServed: 'GB',
      availableLanguage: 'en',
      hoursAvailable: biz().openingHoursSpecification,
    });
  });
  it('BreadcrumbList items are absolute and ordered; home is the origin', () => {
    const b = breadcrumbJsonLd([
      { name: 'Home', path: '/' },
      { name: 'M25', path: '/emergency-tyre/m25' },
      { name: 'M25 junctions 6–10', path: '/emergency-tyre/m25/j6-j10' },
    ]) as any;
    expect(b['@type']).toBe('BreadcrumbList');
    expect(b.itemListElement.map((i: any) => i.item)).toEqual([
      expect.stringMatching(/^https:\/\/[^/]+$/),
      expect.stringMatching(/\/emergency-tyre\/m25$/),
      expect.stringMatching(/\/emergency-tyre\/m25\/j6-j10$/),
    ]);
    expect(b.itemListElement[0]['@type']).toBe('ListItem');
  });
  it('FAQPage mirrors the array and survives </script> in answers', () => {
    const faqs = [{ q: 'Q1?', a: 'A <b>1</b></script>' }, { q: 'Q2?', a: 'A2' }];
    const f = faqJsonLd(faqs) as any;
    expect(f.mainEntity.map((m: any) => m.name)).toEqual(['Q1?', 'Q2?']);
    expect(jsonLdString(f)).not.toContain('<');
  });
});

describe('site @graph (PR-A1)', () => {
  const fixture: SchemaFacts = {
    name: 'Emergency Tyre London',
    phone: { e164: '+442080000000' },
    serviceAreas: [{ name: 'Greater London', kind: 'region', towns: [] }],
    sameAs: ['https://www.facebook.com/example', 'https://www.yell.com/biz/example'],
    legalName: 'Example Tyres Ltd',
    companyNo: '12345678',
  };
  const confirmedRows = pricesPage.rows.map((r) => ({ ...r, ownerConfirmed: true }));

  it('has a WebSite node published by the business, and logo + image on the business', () => {
    const g = siteJsonLd() as any;
    expect(g['@context']).toBe('https://schema.org');
    const web = g['@graph'].find((n: any) => n['@type'] === 'WebSite');
    expect(web['@id']).toMatch(/\/#website$/);
    expect(web.publisher).toEqual({ '@id': biz(g)['@id'] });
    expect(web.potentialAction).toBeUndefined();
    expect(biz(g)['@id']).toMatch(/\/#business$/);
    expect(biz(g).logo).toMatch(/^https:\/\/[^/]+\/logo\.png$/);
    expect(biz(g).image).toMatch(/^https:\/\/[^/]+\/opengraph-image$/);
  });

  it("today's config: verified identity, real telephone, no profiles or prices", () => {
    expect(site.phone.e164).toBe('+447882375227');
    expect(site.phone.e164).not.toBe(PLACEHOLDER_PHONE.e164);
    const b = biz();
    expect(b.telephone).toBe('+447882375227');
    for (const k of ['sameAs', 'priceRange']) expect(b[k], k).toBeUndefined();
    expect(b.contactPoint.telephone).toBe('+447882375227');
    expect(b.legalName).toBe('247 EMERGENCY TYRES LONDON LTD');
    expect(b.identifier.value).toBe('17575427');
    expect(JSON.stringify(siteJsonLd())).not.toContain(PLACEHOLDER_PHONE.e164);
  });

  it('fixture data: every optional fact appears', () => {
    const b = biz(siteJsonLd(fixture, confirmedRows) as any);
    expect(b.telephone).toBe('+442080000000');
    expect(b.sameAs).toEqual(fixture.sameAs);
    expect(b.legalName).toBe('Example Tyres Ltd');
    expect(b.identifier).toEqual({ '@type': 'PropertyValue', name: 'Company number', value: '12345678' });
    expect(b.priceRange).toBe('£35–£169');
  });

  it('never address, geo, aggregateRating or review, even with every fact set', () => {
    for (const g of [siteJsonLd(), siteJsonLd(fixture, confirmedRows)])
      expect(JSON.stringify(g)).not.toMatch(/"address"|"geo"|postalCode|aggregateRating|AggregateRating|"review"/);
  });
  it('placeholder phone: no telephone and no contactPoint', () => {
    const b = biz(siteJsonLd({ ...fixture, phone: { e164: PLACEHOLDER_PHONE.e164 } }) as any);
    expect(b.telephone).toBeUndefined();
    expect(b.contactPoint).toBeUndefined();
  });

  it('priceRange only when every row is owner-confirmed, from the /prices figures', () => {
    expect(priceRange(pricesPage.rows)).toBeUndefined();
    expect(priceRange([{ ...confirmedRows[0] }, { ...confirmedRows[1], ownerConfirmed: false }])).toBeUndefined();
    expect(priceRange([])).toBeUndefined();
    expect(priceRange([{ item: 'a', from: '£49', ownerConfirmed: true }, { item: 'b', from: '£119', ownerConfirmed: true }])).toBe('£49–£119');
    expect(priceRange([{ item: 'a', from: 'on the phone', ownerConfirmed: true }])).toBeUndefined();
  });
});
