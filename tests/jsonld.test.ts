import { describe, expect, it } from 'vitest';
import { breadcrumbJsonLd, faqJsonLd, jsonLdString, siteJsonLd } from '@/lib/jsonld';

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
