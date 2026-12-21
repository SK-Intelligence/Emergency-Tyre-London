import { describe, expect, it } from 'vitest';
import { allPages } from '@/lib/routes';
import { site } from '@/lib/config';

describe('"affordable" with the from-price (owner 2026-12-21)', () => {
  it('is on the home, areas index and most area/service titles, never "cheap", and every title/description stays in limits', () => {
    const from = site.trust.tyresFromGbp;
    if (!from) return;
    const titled = allPages.filter((p) => /^Affordable /.test(p.title));
    expect(titled.length).toBeGreaterThan(25);
    expect(allPages.find((p) => p.path === '/')!.title).toMatch(/^Affordable .*£\d+/);
    expect(allPages.filter((p) => p.description.includes(`Affordable tyres from £${from}.`)).length).toBeGreaterThan(10);
    for (const p of allPages) {
      expect(p.title.replace(/&/g, '&amp;').length).toBeLessThanOrEqual(60);
      expect(p.description.length).toBeLessThanOrEqual(155);
      expect(`${p.title} ${p.description}`).not.toMatch(/\bcheap(est)?\b/i);
    }
  });

  it('leaves booked, HGV and run-flat pages plain (no bookings; no £80 floor there)', () => {
    for (const slug of ['booked-mobile-tyre-fitting', 'truck-hgv-tyres', 'run-flat-tyres']) {
      const p = allPages.find((x) => x.path === `/services/${slug}`)!;
      expect(p).toBeDefined();
      expect(`${p.title} ${p.description}`).not.toMatch(/affordable/i);
    }
  });
});
