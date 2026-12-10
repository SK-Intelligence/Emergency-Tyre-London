import { expect, type Page } from '@playwright/test';

export const dialog = (page: Page) => page.locator('dialog.qh[open]');

/** Open the quick-help sheet in place from the home page hero. Waits for hydration so the link does not navigate. */
export async function openChat(page: Page, path = '/') {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page).getByText("You're not on your own. Are you somewhere safe?")).toBeVisible();
}

export const answerSafe = (page: Page) => dialog(page).getByRole('button', { name: "Yes, I'm safe" }).click();
export const typeLocation = async (page: Page, text = 'A406 Brent Cross') => {
  await dialog(page).getByLabel(/road or postcode/i).fill(text);
  await dialog(page).getByRole('button', { name: 'Next', exact: true }).click();
};
export const pickProblem = (page: Page, label = 'Flat or slow puncture') =>
  dialog(page).getByRole('button', { name: label }).click();
export const submitPhone = async (page: Page, phone: string) => {
  await dialog(page).getByLabel(/your mobile number/i).fill(phone);
  await dialog(page).getByRole('button', { name: 'Send to the team' }).click();
};

/** Drive steps 1-4 (manual location) and submit. */
export async function runChat(page: Page, phone: string) {
  await answerSafe(page);
  await expect(dialog(page).getByText("Good. Where's the car?")).toBeVisible();
  await typeLocation(page);
  await expect(dialog(page).getByText('Got it. What happened to the tyre?')).toBeVisible();
  await pickProblem(page);
  await expect(dialog(page).getByText(/Last thing: your mobile number/)).toBeVisible();
  await submitPhone(page, phone);
}

/** Open + run the whole chat to the queue screen. */
export async function journeyToQueue(page: Page, phone: string, path = '/') {
  await openChat(page, path);
  await runChat(page, phone);
  await expect(dialog(page).getByRole('heading', { name: /Message sent/ })).toBeVisible({ timeout: 15_000 });
}

export const countPosts = (page: Page) => {
  const state = { n: 0 };
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/api/callback')) state.n++;
  });
  return state;
};

/** The screen title. Some states give it role=status/alert, so getByRole('heading') cannot be relied on. */
export const title = (page: Page) => dialog(page).locator('#qh-title');
