import { test, expect } from '../fixtures/test';

test.describe('home', () => {
  test('sections appear in the designed order', async ({ page }) => {
    await page.goto('/');
    // Document order of the landmarks: hero h1, motorway safety note, how it works, areas, FAQ.
    const order = await page.evaluate(() => {
      const pos = (el: Element | null) => (el ? Array.from(document.querySelectorAll('*')).indexOf(el) : -1);
      const h2 = (re: RegExp) => Array.from(document.querySelectorAll('main h2')).find((h) => re.test(h.textContent ?? '')) ?? null;
      return [
        pos(document.querySelector('main h1')),
        pos(document.querySelector('aside[aria-label="Motorway safety"]')),
        pos(h2(/how it works/i)),
        pos(h2(/areas we cover/i)),
        pos(h2(/questions/i)),
      ];
    });
    for (const i of order) expect(i, `a home section is missing: ${JSON.stringify(order)}`).toBeGreaterThan(-1);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  test('header and hero Call now links use the tel: number', async ({ page }) => {
    await page.goto('/');
    const tels = await page.locator('a[href^="tel:"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(tels.length).toBeGreaterThan(2);
    for (const t of tels) expect(['tel:+447941547504', 'tel:999']).toContain(t);
    await expect(page.locator('main').getByRole('link', { name: /call now/i }).first()).toHaveAttribute('href', 'tel:+447941547504');
  });

  test('desktop shows the phone number as visible text in the header', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.locator('header a[href="tel:+447941547504"]').first()).toBeVisible();
    await expect(page.locator('header').getByText('07941 547504').first()).toBeVisible();
  });

  test('unset optional fields leave no placeholder text anywhere', async ({ page, request }) => {
    for (const path of ['/', '/contact', '/mobile-tyre-fitting/croydon']) {
      const html = await (await request.get(path)).text();
      const body = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
      const text = body.replace(/<[^>]+>/g, ' ');
      expect(text, `${path} shows "[...]" placeholder`).not.toMatch(/\[[A-Za-z ]{2,}\]/);
      expect(text, `${path} shows undefined/null`).not.toMatch(/\b(undefined|null|NaN)\b/);
    }
    // WhatsApp is set (owner, 2026-11-17): the hero offers it as a quiet link to wa.me with a pre-filled message.
    await page.goto('/');
    await expect(page.locator('main a[href^="https://wa.me/447941547504?text="]')).toHaveCount(1);
  });
});
