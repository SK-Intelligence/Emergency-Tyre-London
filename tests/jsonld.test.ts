import { describe, expect, it } from 'vitest';
import { breadcrumbJsonLd, faqJsonLd, jsonLdString, PAGE_TYPES, pageJsonLd, priceRange, type SchemaFacts, serviceName, serviceType, siteJsonLd } from '@/lib/jsonld';
import { allPages } from '@/lib/routes';
import { areas } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { motorwayServiceAreas, PLACEHOLDER_PHONE, site } from '@/lib/config';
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
    expect(serviceName('Affordable Mobile Puncture Repair London | Near Me, 24/7')).toBe('Mobile Puncture Repair London');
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
    trust: { tyresFromGbp: 80 },
  };
  it('emits no priceRange when the from-price is unset and no price row is eligible', () => {
    const b = biz(siteJsonLd({ ...fixture, trust: { tyresFromGbp: null } }, pricesPage.rows.map((r) => ({ ...r, jsonLdEligible: false }))) as any);
    expect(b.priceRange).toBeUndefined();
  });
  const confirmedRows = pricesPage.rows.map((r) => ({ ...r, ownerConfirmed: true, jsonLdEligible: true }));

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

  it("today's config: verified identity, real telephone, sameAs is exactly the checked records; priceRange is the owner-confirmed floor", () => {
    expect(site.phone.e164).toBe('+447882375227');
    expect(site.phone.e164).not.toBe(PLACEHOLDER_PHONE.e164);
    const b = biz();
    expect(b.telephone).toBe('+447882375227');
    expect(b.sameAs).toEqual([
      'https://find-and-update.company-information.service.gov.uk/company/17575427',
      'https://emergencytyreslondon.freeindex.co.uk',
      'https://www.google.com/maps?cid=5951470832207905718',
      'https://uk.trustpilot.com/review/emergencytyrelondon.co.uk',
    ]);
    // The GBP has real Google reviews; self-serving review markup is still never emitted.
    expect(b.aggregateRating).toBeUndefined();
    expect(b.review).toBeUndefined();
    expect(JSON.stringify(siteJsonLd())).not.toMatch(/aggregateRating|AggregateRating|"review"|g\.page\/r\//);
    expect(b.priceRange).toBe(`From £${site.trust.tyresFromGbp}`);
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
    expect(b.priceRange).toBe('£30–£120');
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
    expect(priceRange(pricesPage.rows)).toBeUndefined(); // placeholders are never JSON-LD eligible
    expect(priceRange([{ ...confirmedRows[0] }, { ...confirmedRows[1], ownerConfirmed: false }])).toBeUndefined();
    expect(priceRange(pricesPage.rows.map((r) => ({ ...r, ownerConfirmed: true })))).toBeUndefined();
    expect(priceRange([])).toBeUndefined();
    expect(priceRange([{ item: 'a', from: '£49', ownerConfirmed: true, jsonLdEligible: true }, { item: 'b', from: '£119', ownerConfirmed: true, jsonLdEligible: true }])).toBe('£49–£119');
    expect(priceRange([{ item: 'a', from: 'on the phone', ownerConfirmed: true, jsonLdEligible: true }])).toBeUndefined();
  });
});

describe('pageJsonLd (L2 entity graph)', () => {
  const graph = (path: string) => (pageJsonLd(path) as any)['@graph'] as any[];
  const page = (path: string) => graph(path).find((n) => PAGE_TYPES.has(n['@type']));
  const service = (path: string) => graph(path).find((n) => n['@type'] === 'Service');
  const bizId = biz()['@id'];
  const ids = (list: any) => list.itemListElement.map((i: any) => new URL(i.url).pathname);

  it('every page yields exactly one *Page node of the expected type, part of #website and about #business', () => {
    const expected: Record<string, string> = {
      '/mobile-tyre-fitting': 'CollectionPage',
      '/services': 'CollectionPage',
      '/emergency-tyre/m25': 'CollectionPage',
      '/about': 'AboutPage',
      '/contact': 'ContactPage',
    };
    for (const p of allPages) {
      const g = graph(p.path);
      const pages = g.filter((n) => PAGE_TYPES.has(n['@type']));
      expect(pages, p.path).toHaveLength(1);
      expect(pages[0]['@type'], p.path).toBe(expected[p.path] ?? 'WebPage');
      expect(pages[0]['@id'], p.path).toMatch(/#webpage$/);
      expect(pages[0].name).toBe(p.title);
      expect(pages[0].inLanguage).toBe('en-GB');
      expect(pages[0].isPartOf['@id']).toMatch(/\/#website$/);
      expect(pages[0].about).toEqual({ '@id': bizId });
      expect(g.some((n) => n['@id'] === bizId), 'business node stays site-wide only').toBe(false);
    }
  });

  it('home: WebPage, url is the origin, mainEntity #business', () => {
    const h = page('/');
    expect(h['@type']).toBe('WebPage');
    expect(h.url).toMatch(/^https:\/\/[^/]+$/);
    expect(h['@id']).toBe(`${h.url}/#webpage`);
    expect(h.mainEntity).toEqual({ '@id': bizId });
    expect(service('/')).toBeUndefined();
  });

  it('/about and /contact: mainEntity #business; /faq, /prices, /safety have no mainEntity', () => {
    expect(page('/about').mainEntity).toEqual({ '@id': bizId });
    expect(page('/contact').mainEntity).toEqual({ '@id': bizId });
    for (const p of ['/faq', '/prices', '/safety']) {
      expect(page(p).mainEntity, p).toBeUndefined();
      expect(service(p), p).toBeUndefined();
    }
  });

  it('service page: catalog ID, provider, applicable service areas and no offers', () => {
    const catalog = biz().hasOfferCatalog.itemListElement.map((o: any) => o.itemOffered);
    services.forEach((s, i) => {
      const path = `/services/${s.slug}`;
      const svc = service(path);
      expect(svc['@id']).toBe(catalog[i]['@id']);
      expect(svc['@id']).toBe(`${page(path).url}#service`);
      expect(page(path).mainEntity).toEqual({ '@id': svc['@id'] });
      expect(svc.name).toBe(catalog[i].name);
      expect(svc.serviceType).toBe(catalog[i].serviceType);
      expect(svc.provider).toEqual({ '@id': bizId });
      if (s.offeringOnly?.areaServed === false) expect(svc.areaServed).toBeUndefined();
      else if (s.slug === 'm4-emergency-tyre-fitting') {
        expect(svc.areaServed).toEqual([{ '@type': 'Place', name: motorwayServiceAreas.m4.name }]);
      } else if (s.slug === 'motorway-m25-callout') {
        expect(svc.areaServed).toEqual(Object.values(motorwayServiceAreas).map(({ name }) => ({ '@type': 'Place', name })));
      }
      else expect(svc.areaServed.map((a: any) => a.name)).toEqual(site.serviceAreas.filter((a) => a.gbp).map((a) => a.name));
      expect(svc.offers).toBeUndefined();
    });
  });

  it('area with a Wikidata match reuses the site areaServed node', () => {
    const svc = service('/mobile-tyre-fitting/hillingdon');
    expect(svc['@id']).toMatch(/\/mobile-tyre-fitting\/hillingdon#service$/);
    expect(svc.name).toBe('Mobile tyre fitting in Hillingdon');
    expect(svc.serviceType).toBe('Mobile tyre fitting');
    expect(svc.areaServed).toEqual({ '@type': 'AdministrativeArea', name: 'Hillingdon', sameAs: 'https://www.wikidata.org/wiki/Q205690' });
    expect(svc.provider).toEqual({ '@id': bizId });
  });

  it('area without a service-area match gets a plain place with no Wikidata id', () => {
    const unmatched = areas.filter((a) => !site.serviceAreas.some((s) => s.name === a.name));
    expect(unmatched.length).toBeGreaterThan(0);
    for (const a of unmatched) {
      const svc = service(`/mobile-tyre-fitting/${a.slug}`);
      expect(svc.areaServed, a.slug).toEqual({ '@type': a.kind === 'corridor' ? 'Place' : 'AdministrativeArea', name: a.name });
    }
  });

  it('M25 range: Emergency tyre fitting Service on the M25 range', () => {
    const r = m25Ranges.find((x) => x.slug === 'j6-j10')!;
    const svc = service('/emergency-tyre/m25/j6-j10');
    expect(svc['@id']).toMatch(/\/emergency-tyre\/m25\/j6-j10#service$/);
    expect(svc.serviceType).toBe('Emergency tyre fitting');
    expect(svc.areaServed).toEqual({ '@type': 'Place', name: `M25 ${r.routeLabel}` });
    expect(svc.provider).toEqual({ '@id': bizId });
  });

  it('hubs: CollectionPage with an ItemList of exactly the links the hub renders, in order', () => {
    const hubs = areas.filter((a) => a.kind === 'hub');
    const rest = areas.filter((a) => a.kind !== 'hub');
    expect(ids(page('/mobile-tyre-fitting').mainEntity)).toEqual([...hubs, ...rest].map((a) => `/mobile-tyre-fitting/${a.slug}`));
    expect(ids(page('/services').mainEntity)).toEqual(services.map((s) => `/services/${s.slug}`));
    expect(ids(page('/emergency-tyre/m25').mainEntity)).toEqual(m25Ranges.map((r) => `/emergency-tyre/m25/${r.slug}`));
    for (const p of ['/mobile-tyre-fitting', '/services', '/emergency-tyre/m25']) {
      const list = page(p).mainEntity;
      expect(list['@type']).toBe('ItemList');
      expect(list.itemListElement.map((i: any) => i.position)).toEqual(list.itemListElement.map((_: any, i: number) => i + 1));
      expect(service(p)).toBeUndefined();
    }
    expect(ids(page('/mobile-tyre-fitting').mainEntity)).not.toContain('/emergency-tyre/m25');
  });

  it('no forbidden keys or types on any page graph', () => {
    const forbiddenKeys = new Set(['address', 'geo', 'postalCode', 'aggregateRating', 'review', 'reviews', 'offers', 'price', 'priceRange', 'priceSpecification']);
    const forbiddenTypes = new Set(['PostalAddress', 'GeoCoordinates', 'AggregateRating', 'Review', 'Offer']);
    const walk = (v: unknown, path: string): void => {
      if (Array.isArray(v)) v.forEach((x) => walk(x, path));
      else if (v && typeof v === 'object')
        for (const [k, x] of Object.entries(v)) {
          expect(forbiddenKeys.has(k), `${path}: ${k}`).toBe(false);
          if (k === '@type') expect(forbiddenTypes.has(String(x)), `${path}: ${String(x)}`).toBe(false);
          walk(x, path);
        }
    };
    for (const p of allPages) walk(pageJsonLd(p.path), p.path);
    for (const p of allPages) expect(JSON.stringify(pageJsonLd(p.path)), p.path).not.toMatch(/Wills Crescent|TW3/);
  });

  it('dateModified appears only when the page has its own updatedOn, and equals it', () => {
    for (const p of allPages) expect(page(p.path).dateModified, p.path).toBe(p.updatedOn);
    expect(allPages.some((p) => !p.updatedOn), 'a page without updatedOn exists to cover the absent case').toBe(true);
  });

  it('uses the same page description as the search metadata', () => {
    for (const p of allPages) expect(page(p.path).description, p.path).toBe(p.description);
  });

  it('unknown path throws rather than emitting a page node', () => {
    expect(() => pageJsonLd('/nope')).toThrow();
  });
});
