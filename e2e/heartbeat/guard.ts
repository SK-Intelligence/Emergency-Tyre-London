// Shared fixture for the live-site heartbeat. Every page in every heartbeat spec:
//  - aborts any POST /api/callback and records it (the test then fails): a heartbeat must never page the dispatcher;
//  - answers POST /api/event locally (204), so the owner's daily action counts are not inflated by the check;
//  - answers Google tag requests with an empty local script and records them, so no visit reaches Google Analytics
//    and the consent check can see whether the tag was requested.
import { test as base, expect } from '@playwright/test';
import { site } from '../../lib/config';

export type Guard = { callbackPosts: string[]; googleRequests: string[] };

export const test = base.extend<{ guard: Guard }>({
  guard: [
    async ({ context }, use) => {
      const guard: Guard = { callbackPosts: [], googleRequests: [] };
      await context.route('**/api/callback**', (route) => {
        if (route.request().method() !== 'GET') {
          guard.callbackPosts.push(route.request().url());
          return route.abort('blockedbyclient');
        }
        return route.continue();
      });
      await context.route('**/api/event', (route) => route.fulfill({ status: 204, body: '' }));
      await context.route(/^https:\/\/(www\.)?(googletagmanager|google-analytics)\.com\//, (route) => {
        guard.googleRequests.push(route.request().url());
        return route.fulfill({ status: 200, contentType: 'text/javascript', body: '/* heartbeat: blocked */' });
      });
      await use(guard);
      expect(guard.callbackPosts, 'the heartbeat must never send a callback request').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export const SITE = site;
export const BUSINESS_TEL = `tel:${site.phone.e164}`;
