// Monthly heartbeat: read-only Playwright checks against the LIVE site (.github/workflows/monthly-heartbeat.yml).
// No webServer, no globalSetup, no Redis: the specs in e2e/heartbeat talk to production directly.
// Nothing is submitted: every spec blocks POST /api/callback and fails if one is attempted, so the
// dispatcher is never paged (the dispatch path is covered by the monthly /api/dispatch-selftest cron).
//
//   npx playwright test -c playwright.heartbeat.config.ts
//   HEARTBEAT_URL=https://emergency-tyre-london.vercel.app npx playwright test -c playwright.heartbeat.config.ts
import { defineConfig, devices } from '@playwright/test';

const baseURL = (process.env.HEARTBEAT_URL || 'https://emergencytyrelondon.co.uk').replace(/\/$/, '');

export default defineConfig({
  testDir: './e2e/heartbeat',
  outputDir: './.omc/artifacts/heartbeat-results',
  // One worker: the live site rate-limits per IP, and the checks are few.
  workers: 1,
  fullyParallel: false,
  forbidOnly: true,
  // One retry absorbs a network blip between the runner and the site; a check that fails twice is real.
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['json', { outputFile: '.omc/artifacts/heartbeat-results.json' }]],
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    {
      name: 'phone',
      use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
    },
  ],
});
