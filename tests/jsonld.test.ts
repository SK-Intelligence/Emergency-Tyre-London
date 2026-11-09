import { describe, expect, it } from 'vitest';
import { breadcrumbJsonLd, faqJsonLd, jsonLdString, serviceName, siteJsonLd } from '@/lib/jsonld';
import { services } from '@/content/services';

describe('jsonld', () => {
  it('site schema is TireShop + EmergencyService with no rating or address', () => {
    const s = JSON.stringify(siteJsonLd());
    expect(s).toContain('"TireShop"');
    expect(s).toContain('"EmergencyService"');
    expect(s).not.toMatch(/aggregateRating|AggregateRating|"address"|"review"/);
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
    const s = siteJsonLd() as any;
    const cat = s.hasOfferCatalog;
    expect(cat['@type']).toBe('OfferCatalog');
    expect(cat.itemListElement).toHaveLength(services.length);
    cat.itemListElement.forEach((offer: any, i: number) => {
      expect(offer['@type']).toBe('Offer');
      const svc = offer.itemOffered;
      expect(svc['@type']).toBe('Service');
      expect(svc.name).toBe(serviceName(services[i].title));
      expect(svc.name).not.toContain('|');
      expect(svc.serviceType).toBeTruthy();
      expect(svc.url).toMatch(new RegExp(`^https?://[^/]+/services/${services[i].slug}$`));
    });
    expect(JSON.stringify(cat)).not.toMatch(/"price|priceSpecification|priceCurrency/);
  });
  it('serviceName drops the title suffix', () => {
    expect(serviceName('Mobile Puncture Repair London | BS AU 159, 24/7')).toBe('Mobile Puncture Repair London');
  });
});

describe('jsonld shapes (content pages)', () => {
  it('site schema: areaServed, 24/7 hours, telephone, no address/aggregateRating', () => {
    const s = siteJsonLd() as any;
    expect(s['@type']).toEqual(['TireShop', 'EmergencyService']);
    expect(s.areaServed.length).toBeGreaterThan(0);
    expect(s.openingHoursSpecification.dayOfWeek).toHaveLength(7);
    expect(s.telephone).toMatch(/^\+44/);
    expect(s.address).toBeUndefined();
    expect(s.aggregateRating).toBeUndefined();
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
