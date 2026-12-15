import { test, expect } from '../fixtures/test';
import { googleDestinations } from '../../lib/google-measurement';
import { site } from '../../lib/config';

test('disabled Google measurement makes no requests or consent UI on public and private pages', async ({ page }) => {
  test.skip(googleDestinations(site.analytics).length > 0, 'Disabled-default regression only: measurement-enabled.spec.ts covers the enabled configuration (consent-gated, sheet stays in place until accepted).');
  const googleRequests: string[] = [];
  page.on('request', (request) => {
    if (/google-analytics\.com|googletagmanager\.com|googleadservices\.com|doubleclick\.net/.test(request.url())) googleRequests.push(request.url());
  });
  for (const path of ['/?gclid=TesTER-123&phone=07700900123', '/mobile-tyre-fitting/harrow', '/call-me-back', '/q/not-a-real-request']) {
    await page.goto(path);
    await expect(page.getByRole('region', { name: 'Measurement preferences' })).toHaveCount(0);
    expect(await page.evaluate(() => 'dataLayer' in window)).toBe(false);
  }
  expect(googleRequests).toEqual([]);
});
