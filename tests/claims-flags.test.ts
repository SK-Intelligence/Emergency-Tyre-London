// Owner-claim gating with every flag set (the state after B9 written confirmation): content renders the
// firm wording and the Christmas Day and bank holidays FAQ.
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/config', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/config')>();
  return {
    ...actual,
    site: {
      ...actual.site,
      claims: {
        dispatchMinutesConfirmed: true,
        bankHolidaysConfirmed: true,
        personAnswers247Confirmed: true,
        etaRangesConfirmed: true,
        londonArrivalConfirmed: true,
        townArrivalConfirmed: true,
        motorwayPolicyConfirmed: true,
      },
    },
  };
});

const { areas } = await import('@/content/areas');
const { m25Policy, m25Ranges } = await import('@/content/m25');
const { getService } = await import('@/content/services');
const { faqPage, homeFaqs } = await import('@/content/pages');
const { contactMeta } = await import('@/lib/routes');
const { STEPS } = await import('@/components/home/homeData');
const { faqJsonLd } = await import('@/lib/jsonld');
const { CLAIMS, bankHolidayFaq, dispatchStepShort } = await import('@/lib/claims');

describe('all claims confirmed', () => {
  it('renders the bank-holiday FAQ on the 24/7 page, in its visible FAQs and FAQPage JSON-LD', () => {
    const page = getService('24-7-emergency-tyre-fitting')!;
    const faq = bankHolidayFaq();
    expect(faq?.q).toBe('Do you work on Christmas Day and bank holidays?');
    expect(page.faqs).toContainEqual(faq);
    const ld = faqJsonLd(page.faqs) as { mainEntity: Array<{ name: string }> };
    expect(ld.mainEntity.map((e) => e.name)).toContain(faq!.q);
  });

  it('renders firm wording for every claim', () => {
    const v = CLAIMS;
    expect(areas.find((a) => a.slug === 'central-london')!.etaText).toContain(v.londonArrival.variants.area.firm);
    expect(areas[0].etaText).toContain(v.dispatchMinutes.variants.areaEta.firm);
    expect(m25Ranges[0].etaText).toContain(v.dispatchMinutes.variants.m25Eta.firm);
    expect(m25Ranges[0].intro).toContain('within ten minutes');
    expect(m25Policy).toBe(v.motorwayPolicy.variants.m25Policy.firm);
    expect(getService('motorway-m25-callout')!.intro).toContain(v.motorwayPolicy.variants.serviceIntroClause.firm);
    const allDay = getService('24-7-emergency-tyre-fitting')!;
    expect(allDay.intro).toContain(v.personAnswers247.variants.serviceIntro.firm);
    expect(allDay.metaDescription).toContain(': a real person answers.');
    expect(faqPage.intro).toContain(v.personAnswers247.variants.faqIntro.firm);
    expect(faqPage.groups[0].faqs.map((f) => f.a)).toContain(v.bankHolidays.variants.faqAnswer.firm);
    expect(contactMeta.h1).toBe(v.personAnswers247.variants.contactH1.firm);
    expect(homeFaqs[0].a).toContain(v.dispatchMinutes.variants.homeFaq.firm);
    expect(STEPS.map((s) => s.note)).toContain(v.dispatchMinutes.variants.step.firm);
    expect(dispatchStepShort()).toBe(v.dispatchMinutes.variants.stepShort.firm);
  });
});
