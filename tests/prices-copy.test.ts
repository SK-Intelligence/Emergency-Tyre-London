// While no price row is owner-confirmed, the /prices copy must not promise or show figures.
import { describe, expect, it } from 'vitest';
import { pricesPage } from '@/content/pages';

const BANNED = /guide price|figures below|£\s?\d/i;
const anyConfirmed = pricesPage.rows.some((r) => r.ownerConfirmed);

describe('/prices copy', () => {
  it.skipIf(anyConfirmed)('meta description does not promise guide prices', () => {
    expect(pricesPage.metaDescription).not.toMatch(BANNED);
  });

  it.skipIf(anyConfirmed)('intro does not refer to figures or guide prices', () => {
    expect(pricesPage.intro).not.toMatch(BANNED);
  });
});
