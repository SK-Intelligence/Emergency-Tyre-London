import { test, expect, type Page } from '@playwright/test';
import { CONSENT_KEY, googleDestinations } from '../../lib/google-measurement';
import { site } from '../../lib/config';
import { uniquePhone } from '../fixtures/env';
import { answerSafe, dialog, grantGeo, journeyToQueue, mockPlace, openChat, pickProblem, spyNavigate, stubTiles, submitPhone } from '../helpers/chat';
import { mockCallback, respondPaged } from '../helpers/mock';
import { mockStatusPolls } from '../helpers/queue';

test.skip(googleDestinations(site.analytics).length === 0, 'Enabled-mode fixture only: production settings must remain disabled.');
const fakeGoogle = async (page: Page) => {
  await page.context().route('https://www.googletagmanager.com/**', (route) => route.fulfill({ contentType: 'text/javascript', body: 'window.__fakeGoogleLoaded = true;' }));
};
const commands = (page: Page) => page.evaluate(() => ((window as Window & { dataLayer?: IArguments[] }).dataLayer ?? []).map((row) => Array.from(row)));
// The cookie question can be switched off (site.analytics.askConsent). Tests of the notice itself, or of what happens
// before an answer, run only while it is on; the rest run either way through these two helpers.
const ASK = site.analytics.askConsent;
const askTest = ASK ? test : test.skip;
const accept = async (page: Page) => { if (ASK) await page.getByRole('button', { name: 'Accept cookies (recommended)', exact: true }).click(); };
const reject = async (page: Page) => {
  if (!ASK) await page.getByRole('button', { name: 'Cookie preferences', exact: true }).click();
  await page.getByRole('button', { name: 'Reject cookies', exact: true }).click();
};
const loaded = (page: Page) => page.evaluate(() => Boolean((window as Window & { __fakeGoogleLoaded?: boolean }).__fakeGoogleLoaded));

askTest('shows the consent choice above the mobile call button on first visit', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await fakeGoogle(page);
  await page.goto('/');

  const preferences = page.getByRole('region', { name: 'Measurement preferences' });
  const accept = preferences.getByRole('button', { name: 'Accept cookies (recommended)' });
  const reject = preferences.getByRole('button', { name: 'Reject cookies' });
  const call = page.locator('[data-cta="sticky"] a');
  await expect(accept).toBeInViewport({ ratio: 1 });
  await expect(reject).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await call.click({ trial: true });
  expect((await reject.boundingBox())!.y + (await reject.boundingBox())!.height).toBeLessThan((await call.boundingBox())!.y);
  expect(await commands(page)).toEqual([]);
  expect(await loaded(page)).toBe(false);

  await reject.click();
  await page.reload();
  await expect(accept).toHaveCount(0);
  await expect(preferences.getByRole('button', { name: 'Cookie preferences' })).toBeVisible();
  expect(await loaded(page)).toBe(false);
});

for (const [name, size, choose] of [
  ['phone', { width: 390, height: 844 }, 'Accept cookies (recommended)'],
  ['small phone', { width: 320, height: 568 }, 'Reject cookies'],
  ['desktop', { width: 1440, height: 900 }, 'Reject cookies'],
] as const) {
  askTest(`first visit on ${name}: the notice is docked at the bottom, leaves the page clear and never blocks calling`, async ({ page }) => {
    await page.setViewportSize(size);
    await fakeGoogle(page);
    await page.goto('/');
    const notice = (await page.locator('#measurement-banner').boundingBox())!;
    const bar = await page.locator('[data-cta="sticky"]').boundingBox();
    expect(Math.abs(notice.y + notice.height - (bar?.y ?? size.height))).toBeLessThanOrEqual(1);
    // Trial clicks fail if anything would intercept the tap.
    await page.locator('main a[href^="tel:"]').first().click({ trial: true });
    await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click({ trial: true });
    if (bar) await page.locator('[data-cta="sticky"] a').click({ trial: true });
    // The end of the page can be scrolled clear of the notice.
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
    const footer = (await page.locator('footer').boundingBox())!;
    expect(footer.y + footer.height).toBeLessThanOrEqual(notice.y + 1);
    await page.getByRole('button', { name: choose, exact: true }).click();
    await expect(page.locator('#measurement-banner')).toHaveCount(0);
  });
}

test('without JavaScript there is no notice and no blank space under the footer', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.locator('#measurement-banner')).toBeHidden();
  await expect(page.locator('body')).toHaveCSS('padding-bottom', '0px');
  await context.close();
});

askTest('private form pages keep the notice in the page flow', async ({ page }) => {
  await page.goto('/call-me-back');
  await expect(page.locator('#measurement-banner')).toHaveCSS('position', 'static');
});

test('records public decision links and FAQ openings after consent', async ({ page }) => {
  await fakeGoogle(page);
  await page.goto('/');
  const faq = page.locator('[data-ga-faq] summary').first();
  await faq.click();
  await expect(faq.locator('..')).toHaveAttribute('open', '');
  if (ASK) expect(await commands(page)).toEqual([]);
  await faq.click();
  await expect(faq.locator('..')).not.toHaveAttribute('open', '');

  await accept(page);
  await expect.poll(() => loaded(page)).toBe(true);
  const before = (await commands(page)).filter((row) => row[1] === 'faq_open').length;
  await faq.click();
  await expect.poll(async () => (await commands(page)).filter((row) => row[1] === 'faq_open')).toHaveLength(before + 1);
  await faq.click();
  const prices = page.locator('a[href="/prices"]:visible').first();
  await prices.evaluate((link) => link.addEventListener('click', (event) => event.preventDefault(), { once: true }));
  await prices.click();
  expect((await commands(page)).filter((row) => row[1] === 'faq_open' || row[1] === 'view_prices_click').slice(before)).toEqual([
    ['event', 'faq_open', expect.objectContaining({ page_type: 'home', link_location: 'main' })],
    ['event', 'view_prices_click', expect.objectContaining({ page_type: 'home', cta_source: expect.any(String) })],
  ]);
});

test('consent narrows purposes, excludes emergency and private-form taps, then reloads without Google to open the chat', async ({ page }) => {
  await fakeGoogle(page);
  await page.goto('/?gclid=TesTER-123&phone=07700900123');
  if (ASK) expect(await loaded(page)).toBe(false);
  await accept(page);
  await expect.poll(() => loaded(page)).toBe(true);
  const queued = await commands(page);
  expect(queued.find((row) => row[0] === 'consent' && row[1] === 'update')?.[2]).toEqual({ ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied' });
  expect(JSON.stringify(queued)).not.toContain('07700900123');
  // Only the ad click id survives on the landing URL; every other query param is gone from the document too.
  expect(JSON.stringify(queued.find((row) => row[0] === 'config')?.[2])).toContain('gclid=TesTER-123');
  expect(new URL(page.url()).search).toBe('?gclid=TesTER-123');
  await page.evaluate(() => {
    const emergency = document.createElement('a'); emergency.href = 'tel:999'; emergency.textContent = 'Fixture emergency'; emergency.onclick = (event) => event.preventDefault(); document.body.append(emergency); emergency.click();
    const form = document.createElement('form'); const privateCall = document.createElement('a'); privateCall.href = 'tel:+447882375227'; privateCall.onclick = (event) => event.preventDefault(); form.append(privateCall); document.body.append(form); privateCall.click(); form.remove();
    const business = document.querySelector<HTMLAnchorElement>('a[href="tel:+447882375227"]')!; business.addEventListener('click', (event) => event.preventDefault(), { once: true }); business.click();
  });
  expect((await commands(page)).filter((row) => row[1] === 'call_click')).toHaveLength(1);
  await page.locator('a[data-quick-help-variant]').first().click();
  await expect(dialog(page)).toBeVisible({ timeout: 15_000 });
  expect(await loaded(page)).toBe(false);
  expect(await commands(page)).toEqual([]);
});

test('withdrawal reaches another loaded tab and remains denied on history restoration', async ({ page, context }) => {
  await fakeGoogle(page);
  await page.goto('/');
  await accept(page);
  await expect.poll(() => loaded(page)).toBe(true);
  const other = await context.newPage();
  await other.goto('/mobile-tyre-fitting/harrow');
  await expect.poll(() => loaded(other)).toBe(true);
  await page.getByRole('button', { name: 'Cookie preferences', exact: true }).click();
  await page.getByRole('button', { name: 'Reject cookies', exact: true }).click();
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
  await page.getByRole('button', { name: 'Reject cookies', exact: true }).click();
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
  await expect(dialog(page)).toBeVisible();
  expect(await loaded(page)).toBe(false);
  await page.goto('/services');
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
  await other.getByRole('button', { name: 'Reject cookies', exact: true }).click();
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
  await reject(page);
  await expect(page.getByRole('button', { name: 'Cookie preferences', exact: true })).toBeVisible();
  await expect(page.locator('input[name="phone"]')).toHaveValue('07700900123');
  await expect(page.locator('input[name="location"]')).toHaveValue('Test car park');
  expect(await page.evaluate(() => (window as Window & { __sameDocument?: boolean }).__sameDocument)).toBe(true);
  expect(await loaded(page)).toBe(false);
});

// The in-place sheet holds private callback fields, so Google must never begin while it is mounted.
const sheet = (page: Page) => page.locator('dialog.qh[open]');
const openSheet = async (page: Page) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
  await expect(sheet(page)).toBeVisible();
};
const trackGoogle = (page: Page) => {
  const requests: string[] = [];
  page.on('request', (request) => { if (request.url().startsWith('https://www.googletagmanager.com/')) requests.push(request.url()); });
  return requests;
};
// The modal sheet makes the banner unreachable by a real tap, so the accept is dispatched on the button directly.
const acceptBehindSheet = (page: Page) => page.getByRole('button', { name: 'Accept cookies (recommended)', exact: true }).dispatchEvent('click');

askTest('before a choice the chat opens in place, and Google gets a cookie-free signal only after it closes', async ({ page }) => {
  await fakeGoogle(page);
  const requests = trackGoogle(page);
  await openSheet(page);
  await expect(page).toHaveURL(/#help$/);
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
  await sheet(page).getByRole('button', { name: 'Close chat' }).click();
  await expect(sheet(page)).toHaveCount(0);
  await expect.poll(() => loaded(page)).toBe(true);
  const sent = await commands(page);
  expect(JSON.stringify(sent.filter((row) => row[0] === 'consent'))).not.toContain('granted');
  expect(sent.filter((row) => row[1] === 'message_team_click')).toHaveLength(1);
});

test('after accepting: the same chat with Share location, no Google while it is open, and one lead once it closes', async ({ page, context }) => {
  await grantGeo(context, { lat: 51.55912, lng: 0.07114, accuracy: 20 });
  await stubTiles(page);
  await mockPlace(page, { postcode: 'IG1 4DR', area: 'Redbridge' });
  await mockCallback(page, (r) => respondPaged(r, { position: 1, deadlineInSec: 600 }));
  await mockStatusPolls(page);
  await fakeGoogle(page);
  await page.goto('/?gclid=TesTER-123');
  await accept(page);
  await expect.poll(() => loaded(page)).toBe(true);
  const requests = trackGoogle(page);
  await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
  await expect(dialog(page)).toBeVisible({ timeout: 15_000 });
  expect(new URL(page.url()).pathname).toBe('/');
  await answerSafe(page);
  await dialog(page).getByRole('button', { name: 'Find me automatically' }).click();
  await expect(dialog(page).getByText('Near IG1 4DR')).toBeVisible();
  await pickProblem(page);
  await submitPhone(page, uniquePhone());
  await expect(dialog(page).getByRole('heading', { name: /Message sent/ })).toBeVisible();
  expect(requests).toEqual([]);
  expect(await loaded(page)).toBe(false);
  await page.goBack();
  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(async () => (await commands(page)).filter((row) => row[1] === 'generate_lead').length).toBe(1);
});

askTest('accepting while the sheet is open starts Google only after the sheet closes', async ({ page }) => {
  await fakeGoogle(page);
  const requests = trackGoogle(page);
  await openSheet(page);
  await acceptBehindSheet(page);
  await page.waitForTimeout(1000);
  expect(requests).toEqual([]);
  expect(await loaded(page)).toBe(false);
  await sheet(page).getByRole('button', { name: 'Close chat' }).click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.locator('dialog.qh')).toHaveCount(0);
  await expect.poll(() => loaded(page)).toBe(true);
  expect(await commands(page)).not.toEqual([]);
});

askTest('consent accepted in another tab while the sheet is open starts Google only after close', async ({ page, context }) => {
  await fakeGoogle(page);
  const requests = trackGoogle(page);
  await openSheet(page);
  const other = await context.newPage();
  await other.goto('/services');
  await accept(other);
  await expect.poll(() => loaded(other)).toBe(true);
  await page.waitForTimeout(1500);
  expect(requests).toEqual([]);
  expect(await loaded(page)).toBe(false);
  expect(await page.evaluate((key) => localStorage.getItem(key), CONSENT_KEY)).toBe('accepted');
  await sheet(page).getByRole('button', { name: 'Close chat' }).click();
  await expect(page.locator('dialog.qh')).toHaveCount(0);
  await expect.poll(() => loaded(page)).toBe(true);
});

askTest('rejecting while the sheet is open never loads Google', async ({ page }) => {
  await fakeGoogle(page);
  const requests = trackGoogle(page);
  await openSheet(page);
  await page.getByRole('button', { name: 'Reject cookies', exact: true }).dispatchEvent('click');
  await sheet(page).getByRole('button', { name: 'Close chat' }).click();
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
  expect(await loaded(page)).toBe(false);
});

askTest('Forward into a closed sheet after Google has loaded reopens the chat without Google, never remounting fields beside gtag', async ({ page }) => {
  await fakeGoogle(page);
  const requests = trackGoogle(page);
  await openSheet(page);
  await acceptBehindSheet(page);
  await page.goBack();
  await expect(page.locator('dialog.qh')).toHaveCount(0);
  await expect.poll(() => requests.length).toBeGreaterThan(0);
  await page.goForward();
  await expect(sheet(page)).toBeVisible({ timeout: 15_000 });
  expect(await loaded(page)).toBe(false);
});

askTest('open, close, accept, then Forward reopens the chat without Google', async ({ page }) => {
  await fakeGoogle(page);
  const requests = trackGoogle(page);
  await openSheet(page);
  await sheet(page).getByRole('button', { name: 'Close chat' }).click();
  await expect(page.locator('dialog.qh')).toHaveCount(0);
  await accept(page);
  await expect.poll(() => requests.length).toBeGreaterThan(0);
  await page.goForward();
  await expect(sheet(page)).toBeVisible({ timeout: 15_000 });
  expect(await loaded(page)).toBe(false);
});

test('closing the sheet returns focus to the launcher that opened it', async ({ page }) => {
  await fakeGoogle(page);
  await openSheet(page);
  await sheet(page).getByRole('button', { name: 'Close chat' }).click();
  await expect(page.locator('dialog.qh')).toHaveCount(0);
  await expect(page.locator('a[data-quick-help-variant]:focus')).toHaveCount(1);
});

// A stand-in gtag runtime: turns each dataLayer event command into a google-analytics collect beacon (en=<event>).
const fakeCollect = async (page: Page) => {
  await page.context().route('https://www.googletagmanager.com/**', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `window.__fakeGoogleLoaded = true; (function () {
      var send = function (row) { if (row[0] === 'event') navigator.sendBeacon('https://www.google-analytics.com/g/collect?en=' + encodeURIComponent(row[1])); };
      var dl = window.dataLayer; dl.forEach(function (r) { send(Array.from(r)); });
      var push = dl.push.bind(dl); dl.push = function (r) { send(Array.from(r)); return push(r); };
    })();`,
  }));
  await page.context().route('https://www.google-analytics.com/**', (route) => route.fulfill({ status: 204, body: '' }));
};
const collected = (page: Page) => {
  const events: string[] = [];
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (url.hostname === 'www.google-analytics.com' && url.pathname === '/g/collect') events.push(url.searchParams.get('en') ?? '');
  });
  return events;
};
const tapPhone = (page: Page) => page.evaluate(() => {
  const link = document.querySelector<HTMLAnchorElement>('a[href^="tel:+"]')!;
  link.addEventListener('click', (event) => event.preventDefault(), { once: true });
  link.click();
});

askTest('call_click reaches Google cookie-free before a choice and with consent after Accept, never with a phone number', async ({ page }) => {
  await fakeCollect(page);
  const events = collected(page);
  await page.goto('/?gclid=TesTER-123&phone=07700900123');
  expect(await commands(page)).toEqual([]);
  await tapPhone(page);
  await expect.poll(() => events.filter((en) => en === 'call_click').length).toBe(1);
  expect(JSON.stringify((await commands(page)).filter((row) => row[0] === 'consent'))).not.toContain('granted');
  expect(JSON.stringify(await commands(page))).not.toContain('07700900123');
  await expect(page.locator('#measurement-banner')).toBeVisible();
  // The notice still works afterwards, and coming back to the tab keeps the page as it was.
  await page.evaluate(() => { (window as Window & { __sameDocument?: boolean }).__sameDocument = true; window.dispatchEvent(new Event('focus')); });
  expect(await page.evaluate(() => (window as Window & { __sameDocument?: boolean }).__sameDocument)).toBe(true);
  await accept(page);
  await expect.poll(async () => JSON.stringify((await commands(page)).filter((row) => row[1] === 'update'))).toContain('granted');
  await tapPhone(page);
  await expect.poll(() => events.filter((en) => en === 'call_click').length).toBe(2);
  await page.waitForTimeout(500);
  expect(events.filter((en) => en === 'call_click')).toHaveLength(2);
  expect(events).not.toContain('tel_click');
  const sent = (await commands(page)).find((row) => row[0] === 'event' && row[1] === 'call_click');
  expect(sent?.[2]).toMatchObject({ transport_type: 'beacon', page_referrer: '' });
  expect(JSON.stringify(sent)).not.toMatch(/\+44|tel:|TesTER|07700900123/);
});

askTest('before a choice: a chat request is one lead, sent on close, and reopening shows the queue without Google', async ({ page }) => {
  await fakeCollect(page);
  const requests = trackGoogle(page);
  await mockCallback(page, (r) => respondPaged(r, { position: 1, deadlineInSec: 600 }));
  await mockStatusPolls(page);
  await journeyToQueue(page, uniquePhone());
  expect(requests).toEqual([]);
  await page.goBack();
  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(async () => (await commands(page)).filter((row) => row[0] === 'event').map((row) => row[1])).toEqual(['message_team_click', 'generate_lead']);
  expect(await loaded(page)).toBe(true);

  await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
  await expect(dialog(page).getByRole('heading', { name: /Message sent/ })).toBeVisible({ timeout: 15_000 });
  expect(new URL(page.url()).pathname).toBe('/');
  expect(await loaded(page)).toBe(false);
  expect(await commands(page)).toEqual([]);
  // Closing again keeps the visitor on the page and does not repeat the lead.
  await page.goBack();
  await expect(dialog(page)).toHaveCount(0);
  await page.waitForTimeout(500);
  expect((await commands(page)).filter((row) => row[1] === 'generate_lead')).toEqual([]);
});

askTest('before a choice: the chat still opens in place after a call tap', async ({ page }) => {
  await fakeCollect(page);
  await page.goto('/');
  await tapPhone(page);
  await expect.poll(() => loaded(page)).toBe(true);
  await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
  await expect(dialog(page).getByText('Are you somewhere safe?')).toBeVisible();
  expect(new URL(page.url()).pathname).toBe('/');
  expect(await loaded(page)).toBe(false);
});

askTest('before a choice: call and WhatsApp taps inside the chat are counted at once and reach Google after it closes', async ({ page, context }) => {
  await fakeCollect(page);
  const requests = trackGoogle(page);
  const counted: string[] = [];
  await page.route('**/api/event', (route) => { counted.push(JSON.parse(route.request().postData() ?? '{}').type); return route.fulfill({ status: 204, body: '' }); });
  await grantGeo(context, { lat: 51.5591, lng: 0.0711, accuracy: 10 });
  await mockPlace(page, { postcode: 'IG1 4DR', area: 'Redbridge' });
  await stubTiles(page);
  await spyNavigate(page);
  await openChat(page);
  await dialog(page).locator('a[href^="tel:+"]').first().evaluate((link: HTMLAnchorElement) => {
    link.addEventListener('click', (event) => event.preventDefault(), { once: true });
    link.click();
  });
  await answerSafe(page);
  await dialog(page).getByRole('button', { name: 'Find me automatically' }).click();
  await dialog(page).getByRole('button', { name: 'WhatsApp us' }).click();
  await expect.poll(() => counted).toEqual(['message_click', 'call_click', 'whatsapp_click']);
  expect(requests).toEqual([]);
  await page.goBack();
  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(async () => (await commands(page)).filter((row) => row[0] === 'event').map((row) => row[1])).toEqual(['message_team_click', 'call_click', 'whatsapp_click']);
  // Forward returns to the chat in a page without Google.
  await page.goForward();
  await expect(dialog(page)).toBeVisible({ timeout: 15_000 });
  await expect.poll(() => loaded(page)).toBe(false);
});

askTest('rejecting while a chat contact is waiting discards it', async ({ page, context }) => {
  await fakeCollect(page);
  const requests = trackGoogle(page);
  await openChat(page);
  const other = await context.newPage();
  await other.goto('/prices');
  await reject(other);
  await other.close();
  await dialog(page).getByRole('button', { name: 'Close chat' }).click();
  await expect(dialog(page)).toHaveCount(0);
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
});

askTest('a first-visit Reject means no contact tap ever reaches Google', async ({ page }) => {
  await fakeCollect(page);
  const requests = trackGoogle(page);
  await page.goto('/?gclid=abcdefghij12');
  await reject(page);
  await tapPhone(page);
  await page.goto('/services');
  await tapPhone(page);
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
  expect(await commands(page)).toEqual([]);
});

test('with storage blocked, nothing is sent before a choice (an earlier Reject could not be remembered)', async ({ page }) => {
  await fakeCollect(page);
  const requests = trackGoogle(page);
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Fixture blocked storage', 'SecurityError'); } }));
  await page.goto('/');
  await tapPhone(page);
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
});

test('rejecting after an early signal switches Google off at once and removes it from the page', async ({ page }) => {
  await fakeCollect(page);
  // Record the off switch across the reload that follows Reject.
  await page.addInitScript((key) => Object.defineProperty(window, key, { set(value) { sessionStorage.setItem('off-switch', String(value)); } }), `ga-disable-${site.analytics.ga4Id}`);
  await page.goto('/');
  await tapPhone(page);
  await expect.poll(() => loaded(page)).toBe(true);
  await reject(page);
  await expect(page).toHaveURL(/#measurement-opt-out$/);
  await expect.poll(() => loaded(page)).toBe(false);
  expect(await page.evaluate(() => sessionStorage.getItem('off-switch'))).toBe('true');
});

test('the site counter gets every kind of contact with the visit source, whatever the cookie choice', async ({ page }) => {
  await fakeGoogle(page);
  const bodies: Record<string, string>[] = [];
  await page.route('**/api/event', (route) => { bodies.push(JSON.parse(route.request().postData() ?? '{}')); return route.fulfill({ status: 204, body: '' }); });
  await page.goto('/?gclid=abcdefghij12');
  await reject(page);
  await tapPhone(page);
  await page.evaluate(() => { for (const href of ['https://wa.me/447882375227', 'mailto:help@example.com', 'tel:999']) {
    const a = document.createElement('a'); a.href = href; a.onclick = (event) => event.preventDefault(); document.body.append(a); a.click();
  } });
  await expect.poll(() => bodies.length).toBe(3);
  expect(bodies).toEqual(['call_click', 'whatsapp_click', 'email_click'].map((type) => ({ type, path: '/', from: 'ad' })));
});

test('call_click is not sent after rejecting measurement', async ({ page }) => {
  await fakeCollect(page);
  const events = collected(page);
  await page.goto('/');
  await accept(page);
  await expect.poll(() => loaded(page)).toBe(true);
  await page.getByRole('button', { name: 'Cookie preferences', exact: true }).click();
  await page.getByRole('button', { name: 'Reject cookies', exact: true }).click();
  await expect(page).toHaveURL(/#measurement-opt-out$/);
  await expect.poll(() => loaded(page)).toBe(false);
  events.length = 0;
  await tapPhone(page);
  await page.waitForTimeout(500);
  expect(events).toEqual([]);
});

test('a private same-origin referrer keeps Google off this document, and /track sends no referrer', async ({ page, baseURL }) => {
  await fakeGoogle(page);
  const requests = trackGoogle(page);
  await page.addInitScript((key) => localStorage.setItem(key, 'accepted'), CONSENT_KEY);
  await page.goto('/', { referer: `${baseURL}/track/x?e=1&sig=2` });
  await page.waitForTimeout(1000);
  expect(await loaded(page)).toBe(false);
  expect(requests).toEqual([]);
  const response = await page.request.get('/track/x?e=1&sig=2');
  expect(response.headers()['referrer-policy']).toBe('no-referrer');
});

test('landing params are cleaned in place, and client navigation and Back each send exactly one page_view', async ({ page }) => {
  await fakeCollect(page);
  const events = collected(page);
  await page.goto('/?gclid=abcdefghij12&phone=07700900123');
  await accept(page);
  await expect.poll(() => loaded(page)).toBe(true);
  expect(new URL(page.url()).search).toBe('?gclid=abcdefghij12');
  const home = await page.locator('h1').first().textContent();
  // The stream's Enhanced Measurement owns the landing page_view (the stand-in does not emulate it); we add none.
  expect(events.filter((en) => en === 'page_view')).toHaveLength(0);
  await page.evaluate(() => (window as unknown as { next: { router: { push: (url: string) => void } } }).next.router.push('/services'));
  await page.waitForURL(/\/services$/);
  await expect.poll(() => events.filter((en) => en === 'page_view').length).toBe(1);
  await page.goBack();
  await expect(page.locator('h1').first()).toHaveText(home ?? '');
  await expect.poll(() => events.filter((en) => en === 'page_view').length).toBe(2);
  await page.waitForTimeout(500);
  expect(events.filter((en) => en === 'page_view')).toHaveLength(2);
  expect(JSON.stringify(await commands(page))).not.toContain('07700900123');
});

for (const stored of ['accepted', 'rejected'] as const) {
  test(`a returning visitor (${stored}) never sees the first-visit banner and the page does not shift`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await fakeGoogle(page);
    await page.addInitScript(([key, value]) => {
      localStorage.setItem(key, value);
      (window as Window & { __cls?: number; __bannerSeen?: boolean }).__cls = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
          if (!entry.hadRecentInput) (window as Window & { __cls?: number }).__cls! += entry.value;
        }
      }).observe({ type: 'layout-shift', buffered: true });
      // Any frame in which the banner is rendered counts, not just the settled state.
      const watch = () => {
        const shown = [...document.querySelectorAll('#measurement-banner')].some((el) => el.getClientRects().length > 0);
        if (shown) (window as Window & { __bannerSeen?: boolean }).__bannerSeen = true;
        requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    }, [CONSENT_KEY, stored]);
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('button', { name: 'Accept cookies (recommended)', exact: true })).toHaveCount(0);
    await expect(page.locator('#measurement-banner')).toHaveCount(0);
    expect(await page.evaluate(() => (window as Window & { __bannerSeen?: boolean }).__bannerSeen ?? false)).toBe(false);
    expect(await page.evaluate(() => document.documentElement.dataset.consent)).toBe('set');
    expect(await page.evaluate(() => (window as Window & { __cls?: number }).__cls)).toBeLessThanOrEqual(0.1);
    await page.screenshot({ path: '.omc/artifacts/screens/consent-returning-390.png' });
  });
}

test('choosing hands focus to the main content; the footer link focuses the panel heading', async ({ page }) => {
  await fakeGoogle(page);
  await page.goto('/');
  await reject(page);
  // With the question off Google is already running, so Reject reloads the page instead.
  if (ASK) await expect(page.locator('#main')).toBeFocused();
  else await expect(page).toHaveURL(/#measurement-opt-out$/);
  await page.getByRole('button', { name: 'Cookie preferences' }).click();
  await expect(page.getByRole('heading', { name: 'Cookies: OK to measure visits?' })).toBeFocused();
  const details = page.getByRole('button', { name: 'Details' });
  await expect(details).toHaveAttribute('aria-controls', 'measurement-details');
  await expect(page.locator('#measurement-details')).toBeHidden();
  await details.click();
  await expect(page.locator('#measurement-details')).toBeVisible();
});

// ---- question switched off: no notice, measurement on from the first page, Cookie preferences still turns it off ----
const noAskTest = ASK ? test.skip : test;

noAskTest('first visit: no cookie question anywhere, and Google is on with cookies from the first page', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await fakeCollect(page);
  const events = collected(page);
  await page.goto('/?gclid=TesTER-123&phone=07700900123');
  await expect.poll(() => loaded(page)).toBe(true);
  const queued = await commands(page);
  expect(queued.find((row) => row[0] === 'consent' && row[1] === 'update')?.[2]).toEqual({ ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied' });
  expect(JSON.stringify(queued)).not.toContain('07700900123');
  await tapPhone(page);
  await expect.poll(() => events.filter((en) => en === 'call_click').length).toBe(1);
  // Nothing covers the hero buttons, and there is no gap left for a notice.
  await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click({ trial: true });
  for (const path of ['/', '/prices', '/call-me-back', '/send-location']) {
    await page.goto(path);
    await expect(page.getByRole('button', { name: 'Cookie preferences', exact: true })).toBeVisible();
    await expect(page.locator('#measurement-banner')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /accept cookies/i })).toHaveCount(0);
  }
});

noAskTest('turning it off in Cookie preferences sticks: nothing reaches Google on later pages', async ({ page }) => {
  await fakeCollect(page);
  await page.goto('/');
  await expect.poll(() => loaded(page)).toBe(true);
  await reject(page);
  await expect(page).toHaveURL(/#measurement-opt-out$/);
  await expect.poll(() => loaded(page)).toBe(false);
  const requests = trackGoogle(page);
  // Safari drops everything a script saved after about a week: only the server's cookie is left, and it still counts.
  await expect.poll(async () => (await page.context().cookies()).find((c) => c.name === 'etl_measurement_optout')?.value).toBe('1');
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/measurement-optout') && r.status() === 204);
  await page.goto('/prices');
  expect((await (await saved).allHeaders())['set-cookie']).toContain('etl_measurement_optout=1; Max-Age=15552000');
  await page.evaluate(() => localStorage.clear());
  for (const path of ['/services', '/']) {
    await page.goto(path);
    await tapPhone(page);
    await page.waitForTimeout(400);
  }
  expect(requests).toEqual([]);
  expect(await commands(page)).toEqual([]);
});
