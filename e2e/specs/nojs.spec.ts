// JavaScript disabled: the form path must work end to end on both servers.
import { test, expect } from '../fixtures/test';
import { MAIN_URL, NOREDIS_URL, uniquePhone } from '../fixtures/env';

test.use({ javaScriptEnabled: false });

async function fillAndSubmit(page: import('@playwright/test').Page, origin: string, phone: string) {
  await page.goto(`${origin}/`);
  await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
  await expect(page).toHaveURL(/\/call-me-back/);
  await page.getByLabel('Yes', { exact: true }).check();
  await page.getByLabel(/Where are you/).fill('A406 Brent Cross');
  await page.getByLabel('Puncture or flat').check();
  // Submit with the keyboard's Send/Enter (the field has enterkeyhint=send): global `scroll-behavior: smooth`
  // keeps Playwright's click actionability check "unstable" on this long page.
  const field = page.getByLabel(/UK mobile number/);
  await field.fill(phone);
  await field.press('Enter');
}

test.describe('no JavaScript', () => {
  test('the home page has a working tel: Call now link', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main a[href="tel:+447882375227"]').first()).toBeVisible();
  });

  test('"Can\'t talk?" navigates to the noindex /call-me-back form', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
    await expect(page).toHaveURL(/\/call-me-back\?from=%2F/);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText("Message our 24/7 team");
  });

  test('on the dev-mode server a submit lands on the paged result page with a queue position', async ({ page }) => {
    await fillAndSubmit(page, MAIN_URL, uniquePhone());
    await expect(page).toHaveURL(/\/call-me-back\/sent\?state=paged/);
    await expect(page.getByText(/next in the queue|in the queue|dispatcher/i).first()).toBeVisible();
    await expect(page.locator('a[href^="tel:"]').first()).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
  });

  test('on the preview-like server (no channels) a submit lands on the failed page with Call us', async ({ page }) => {
    await fillAndSubmit(page, NOREDIS_URL, uniquePhone());
    await expect(page).toHaveURL(/\/call-me-back\/sent\?state=failed/);
    await expect(page.getByText(/couldn.t send|call us/i).filter({ visible: true }).first()).toBeVisible();
    await expect(page.locator('a[href="tel:+447882375227"]').first()).toBeVisible();
  });

  test('an invalid phone returns to the form with an error message', async ({ page }) => {
    await fillAndSubmit(page, MAIN_URL, '02079460123');
    await expect(page).toHaveURL(/\/call-me-back\?.*error=phone/);
    await expect(page.getByRole('alert')).toHaveText('Enter a UK mobile number, like 07123 456789');
  });
});
