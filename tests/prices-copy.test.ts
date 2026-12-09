// While no price row is owner-confirmed, the /prices copy must not promise or show figures.
import { describe, expect, it } from 'vitest';
import { faqPage, homeFaqs, homeSections, hubSections, pricesPage } from '@/content/pages';

const BANNED = /guide price|figures below|£\s?\d/i;
const anyConfirmed = pricesPage.rows.some((r) => r.ownerConfirmed);

describe('/prices copy', () => {
  it('meta description is at most 155 chars and has the phone CTA', () => {
    expect(pricesPage.metaDescription.length).toBeLessThanOrEqual(155);
    expect(pricesPage.metaDescription).toMatch(/call/i);
  });

  it.skipIf(anyConfirmed)('meta description does not promise guide prices', () => {
    expect(pricesPage.metaDescription).not.toMatch(BANNED);
  });

  it.skipIf(anyConfirmed)('intro does not refer to figures or guide prices', () => {
    expect(pricesPage.intro).not.toMatch(BANNED);
  });

  it.skipIf(anyConfirmed)('FAQ answers do not promise guide prices', () => {
    const answers = faqPage.groups.flatMap((g) => g.faqs.map((f) => f.a));
    // Legal figures (e.g. the tread fine) are fine; only the price promise is banned here.
    for (const a of answers) expect(a).not.toMatch(/guide price|figures below/i);
  });

  it.skipIf(anyConfirmed)('home FAQs, prices FAQs and home/hub sections do not promise guide prices', () => {
    const copy = JSON.stringify([homeFaqs, pricesPage.faqs, homeSections, hubSections]);
    expect(copy).not.toMatch(/guide price|figures below/i);
  });
});
