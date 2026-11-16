import { test, expect, type Page } from '@playwright/test';
import { CONSENT_KEY, googleDestinations } from '../../lib/google-measurement';
import { site } from '../../lib/config';

test.skip(googleDestinations(site.analytics).length === 0, 'Enabled-mode fixture only: production settings must remain disabled.');
const fakeGoogle = async (page: Page) => {
  await page.context().route('https://www.googletagmanager.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body: 'window.__fakeGoogleLoaded = true;' }));
};
const commands = (page: Page) => page.evaluate(() => ((window as Window & { dataLayer?: IArguments[] }).dataLayer ?? []).map((row) => Array.from(row)));
const loaded = (page: Page) => page.evaluate(() => Boolean((window as Window & { __fakeGoogleLoaded?: boolean }).__fakeGoogleLoaded));

test('consent narrows purposes, excludes emergency and private-form taps, then leaves the measured document for callbacks', async ({ page }) => {
  await fakeGoogle(page);
  await page.goto('/?gclid=TesTER-123&phone=07700900123');
  expect(await loaded(page)).toBe(false);
  await page.getByRole('button', { name: 'Accept measurement', exact: true }).click();
  await expect.poll(() => loaded(page)).toBe(true);
  const queued = await commands(page);
  expect(queued.find((row) => row[0] === 'consent' && row[1] === 'update')?.[2]).toEqual({ ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'denied', ad_personalization: 'denied' });
  expect(JSON.stringify(queued)).not.toContain('07700900123');
  expect(JSON.stringify(queued)).not.toContain('TesTER');
  await page.evaluate(() => {
    const emergency = document.createElement('a'); emergency.href = 'tel:999'; emergency.textContent = 'Fixture emergency'; emergency.onclick = (event) => event.preventDefault(); document.body.append(emergency); emergency.click();
    const form = document.createElement('form'); const privateCall = document.createElement('a'); privateCall.href = 'tel:+442079460123'; privateCall.onclick = (event) => event.preventDefault(); form.append(privateCall); document.body.append(form); privateCall.click(); form.remove();
    const business = document.querySelector<HTMLAnchorElement>('a[href="tel:+442079460123"]')!; business.addEventListener('click', (event) => event.preventDefault(), { once: true }); business.click();
  });
  expect((await commands(page)).filter((row) => row[1] === 'tel_click')).toHaveLength(1);
  await page.locator('a[data-quick-help-variant]').first().click();
  await expect(page).toHaveURL(/\/call-me-back\?/);
  expect(await loaded(page)).toBe(false);
  expect(await commands(page)).toEqual([]);
});

test('withdrawal reaches another loaded tab and remains denied on history restoration', async ({ page, context }) => {
  await fakeGoogle(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Accept measurement', exact: true }).click();
  await expect.poll(() => loaded(page)).toBe(true);
  const other = await context.newPage();
  await other.goto('/mobile-tyre-fitting/harrow');
  await expect.poll(() => loaded(other)).toBe(true);
  await page.getByRole('button', { name: 'Cookie preferences', exact: true }).click();
  await page.getByRole('button', { name: 'Reject measurement', exact: true }).click();
  await expect(page).toHaveURL(/#measurement-opt-out$/);
  await expect(other).toHaveURL(/#measurement-opt-out$/);
  await expect.poll(() => loaded(other)).toBe(false);
  await other.goto('/call-me-back');
  await other.goBack();
  // Restoring a frozen document can immediately trigger the consent guard's hard reload.
  await expect(async () => { expect(await loaded(other)).toBe(false); }).toPass({ timeout: 8000 });
  await other.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })));
  expect(await loaded(other)).toBe(false);
});

test('withdrawal wins even when the old accepted storage value cannot be overwritten', async ({ page, context }) => {
  await fakeGoogle(page);
  await page.addInitScript((key) => {
    const original = Storage.prototype.setItem;
    original.call(localStorage, key, 'accepted');
    Storage.prototype.setItem = function (name, value) { if (name === key) throw new DOMException('Fixture blocked storage', 'SecurityError'); return original.call(this, name, value); };
  }, CONSENT_KEY);
  await page.goto('/');
  await expect.poll(() => loaded(page)).toBe(true);
  const other = await context.newPage();
  await other.goto('/services');
  await expect.poll(() => loaded(other)).toBe(true);
  await page.bringToFront();
  await page.getByRole('button', { name: 'Cookie preferences', exact: true }).click();
  await page.getByRole('button', { name: 'Reject measurement', exact: true }).click();
  await expect(page).toHaveURL(/#measurement-opt-out$/);
  await expect.poll(() => loaded(page)).toBe(false);
  await expect(other).toHaveURL(/#measurement-opt-out$/);
  await expect.poll(() => loaded(other)).toBe(false);
  expect(await page.evaluate((key) => localStorage.getItem(key), CONSENT_KEY)).toBe('accepted');
  await page.reload();
  expect(await loaded(page)).toBe(false);
  await page.goto('/services');
  expect(await loaded(page)).toBe(false);
});

test('legacy help hashes and client-side private navigation cannot retain a Google runtime beside callback fields', async ({ page }) => {
  await fakeGoogle(page);
  await page.addInitScript((key) => localStorage.setItem(key, 'accepted'), CONSENT_KEY);
  await page.goto('/#help');
  await expect(page).toHaveURL(/\/call-me-back\?/);
  expect(await loaded(page)).toBe(false);
  await page.goto('/');
  await expect.poll(() => loaded(page)).toBe(true);
  await page.evaluate(() => history.pushState({}, '', '/call-me-back'));
  await expect(page).toHaveURL(/\/call-me-back$/);
  await expect.poll(() => loaded(page)).toBe(false);
  await expect(page.locator('form').first()).toBeVisible();
});


test('remote withdrawal updates an unmeasured private tab before any public navigation', async ({ page, context }) => {
  await fakeGoogle(page);
  await page.addInitScript((key) => localStorage.setItem(key, 'accepted'), CONSENT_KEY);
  const requests: string[] = [];
  page.on('request', (request) => { if (request.url().startsWith('https://www.googletagmanager.com/')) requests.push(request.url()); });
  await page.goto('/call-me-back');
  expect(await loaded(page)).toBe(false);
  const other = await context.newPage();
  await other.goto('/');
  await expect.poll(() => loaded(other)).toBe(true);
  await other.getByRole('button', { name: 'Cookie preferences', exact: true }).click();
  await other.getByRole('button', { name: 'Reject measurement', exact: true }).click();
  await expect(page).toHaveURL(/#measurement-opt-out$/);
  await expect(page.getByRole('button', { name: 'Cookie preferences', exact: true })).toBeVisible();
  await page.evaluate(() => history.pushState({}, '', '/services'));
  await expect(page).toHaveURL(/\/services$/);
  await expect(page.locator('form')).toHaveCount(0);
  expect(await loaded(page)).toBe(false);
  expect(await commands(page)).toEqual([]);
  expect(requests).toEqual([]);
});

test('first rejection on a private callback page preserves the document and unfinished form', async ({ page }) => {
  await fakeGoogle(page);
  await page.goto('/call-me-back');
  await page.locator('input[name="phone"]').fill('07700900123');
  await page.locator('input[name="location"]').fill('Test car park');
  await page.evaluate(() => { (window as Window & { __sameDocument?: boolean }).__sameDocument = true; });
  await page.getByRole('button', { name: 'Reject measurement', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Cookie preferences', exact: true })).toBeVisible();
  await expect(page.locator('input[name="phone"]')).toHaveValue('07700900123');
  await expect(page.locator('input[name="location"]')).toHaveValue('Test car park');
  expect(await page.evaluate(() => (window as Window & { __sameDocument?: boolean }).__sameDocument)).toBe(true);
  expect(await loaded(page)).toBe(false);
});
