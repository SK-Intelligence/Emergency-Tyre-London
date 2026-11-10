import type { APIRequestContext } from '@playwright/test';
import { MAIN_URL } from '../fixtures/env';

/** Sitemap paths (host stripped), "/" first. The sitemap URLs use the configured domain, not localhost. */
export async function sitemapPaths(request: APIRequestContext): Promise<string[]> {
  const r = await request.get(`${MAIN_URL}/sitemap.xml`);
  const xml = await r.text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  return locs.map((l) => {
    const p = new URL(l).pathname;
    return p === '' ? '/' : p;
  });
}
