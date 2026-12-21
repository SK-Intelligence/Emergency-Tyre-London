import { afterEach, describe, expect, it, vi } from 'vitest';

describe('from-price switched off (tyresFromGbp = null)', () => {
  afterEach(() => {
    vi.doUnmock('@/lib/config');
    vi.resetModules();
  });
  it('no title or meta description renders "£null" or "£undefined"', async () => {
    vi.resetModules();
    vi.doMock('@/lib/config', async () => {
      const actual = await vi.importActual<typeof import('@/lib/config')>('@/lib/config');
      const site = { ...actual.site, trust: { ...actual.site.trust, tyresFromGbp: null } };
      return {
        ...actual,
        site,
        fromGbpNote: () => '',
        affordableMeta: <T extends { title: string; metaDescription: string }>(e: T, o?: { title?: boolean }) => actual.withAffordable(e, null, o),
      };
    });
    const { allPages } = await import('@/lib/routes');
    const text = JSON.stringify(allPages);
    expect(allPages.length).toBeGreaterThan(10);
    expect(text).not.toMatch(/£(null|undefined)/);
    expect(text).not.toMatch(/[Ff]rom £/);
    expect(text).not.toMatch(/[Aa]ffordable/);
  });
});
