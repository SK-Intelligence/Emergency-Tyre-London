import { type BrowserContext, type Page, type Route, expect } from '@playwright/test';

export const dialog = (page: Page) => page.locator('dialog.qh[open]');

/** Open the quick-help sheet in place from the home page hero. Waits for hydration so the link does not navigate. */
export async function openChat(page: Page, path = '/') {
  await page.goto(path);
  await page.waitForLoadState('networkidle');
  await page.getByRole('link', { name: /message our 24\/7 team/i }).first().click();
  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page).getByText("Are you somewhere safe?")).toBeVisible();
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

// ---- location fixtures (chat-location.spec) ----

/** Grant geolocation with a fixed fix. */
export async function grantGeo(ctx: BrowserContext, fix: { lat: number; lng: number; accuracy?: number }) {
  await ctx.grantPermissions(['geolocation']);
  await ctx.setGeolocation({ latitude: fix.lat, longitude: fix.lng, accuracy: fix.accuracy ?? 20 });
}

/** Make getCurrentPosition fail with a given code (1 denied, 2 unavailable, 3 timeout). */
export const failGeo = (page: Page, code: 1 | 2 | 3) =>
  page.addInitScript((c) => {
    navigator.geolocation.getCurrentPosition = (_ok, err) =>
      err?.({ code: c, message: 'x', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as GeolocationPositionError);
  }, code);
/** The fix arrives `ms` after the tap. */
export const slowGeo = (page: Page, ms: number) =>
  page.addInitScript((d) => {
    const g = navigator.geolocation;
    const orig = g.getCurrentPosition.bind(g);
    g.getCurrentPosition = (...a: Parameters<Geolocation['getCurrentPosition']>) => void setTimeout(() => orig(...a), d);
  }, ms);
export const denyGeo = (page: Page) => failGeo(page, 1);

/** Mock POST /api/place: a body, or a status code, optionally delayed. Returns the request count. */
export async function mockPlace(page: Page, res: { postcode: string | null; area?: string | null } | number, delayMs = 0) {
  const seen = { n: 0 };
  await page.route('**/api/place', async (route: Route) => {
    seen.n++;
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs));
    if (typeof res === 'number') return route.fulfill({ status: res, contentType: 'application/json', body: '{"ok":false}' }).catch(() => undefined);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(res) }).catch(() => undefined);
  });
  return seen;
}

// 1x1 grey PNG, so tile requests never leave the test machine.
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN89+7dfwAJ2wPj3bZ7mwAAAABJRU5ErkJggg==', 'base64');

/** Serve OSM tiles locally; records each tile request's Referer. */
export async function stubTiles(page: Page) {
  const referers: Array<string | undefined> = [];
  await page.route('https://tile.openstreetmap.org/**', async (route) => {
    referers.push((await route.request().allHeaders())['referer']);
    await route.fulfill({ status: 200, contentType: 'image/png', body: PNG });
  });
  return referers;
}

/** Record popup URLs without leaving the test page. */
export const spyNavigate = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { __etlNav: string[] };
    w.__etlNav = [];
    window.open = (url) => {
      w.__etlNav.push(String(url));
      return null;
    };
  });

/** Count taps inside the open sheet (pointer clicks on buttons/links). */
export const countTaps = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { __taps: number };
    w.__taps = 0;
    document.addEventListener(
      'click',
      (e) => {
        const t = e.target as Element | null;
        if (t?.closest('dialog.qh') && t.closest('button, a')) w.__taps++;
      },
      true,
    );
  });
