// Extended `test`: every test starts from empty Redis (queue + rate-limit buckets), a reset stub and Redis up.
// Rate limits are NOT weakened: the 20-per-IP / 3-per-phone / 60-per-10-min limits stay as shipped; we just
// start each test with empty buckets because every local request shares one IP.
import { test as base, expect } from '@playwright/test';
import { redis, stub } from '../helpers/server';

export const test = base.extend<{ clean: void }>({
  clean: [
    async ({ context }, use) => {
      // Measurement is on from the first page (site.analytics.askConsent): answer Google's tag here, with nothing in it.
      await context.route(/^https:\/\/(www\.)?googletagmanager\.com\//, (route) => route.fulfill({ contentType: 'text/javascript', body: '' }));
      await redis.up();
      await redis.flush();
      await stub.reset();
      await use();
    },
    { auto: true },
  ],
});
export { expect };
