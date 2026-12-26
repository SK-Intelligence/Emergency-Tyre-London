// Lane F e2e. Two servers from ONE `next build` (plan §8.3):
//   :3000  CALLBACK_DEV_MODE=1 + stub channels :4010 + Redis shim (Upstash REST) -> every state reachable
//   :3001  no dev mode, no channels, no Redis                                       -> preview-like 502 / failed
// Redis is a local redis-server behind the Upstash-REST shim (Docker is not available on this host).
// Run `npm run build` first (npm run e2e does).
import { spawnSync } from 'node:child_process';
import { defineConfig, devices } from '@playwright/test';
import { MAIN_URL, NOREDIS_URL, REDIS_CTRL_URL, STUB_URL, mainServerEnv, noRedisServerEnv } from './e2e/fixtures/env';

// Engine for the iPhone projects: WebKit if it can launch, else Chromium + the iPhone descriptor (plan §8.3).
// Probed once here (cached in env so workers do not re-probe); global-setup writes device-engines.json from it.
if (!process.env.E2E_IPHONE_ENGINE) {
  const r = spawnSync(process.execPath, ['e2e/probe-webkit.mjs'], { encoding: 'utf8', cwd: __dirname });
  process.env.E2E_IPHONE_ENGINE = r.stdout.trim().endsWith('webkit') ? 'webkit' : 'chromium-emulation';
}
const iphoneEngine = process.env.E2E_IPHONE_ENGINE as 'webkit' | 'chromium-emulation';
// Measurement is on from the first page: a test browser must never reach the real Google Analytics. page.route stubs
// still work. WebKit has no such flag, so there everything but this machine goes to a dead proxy.
const GOOGLE = ['*.googletagmanager.com', '*.google-analytics.com', 'analytics.google.com', '*.analytics.google.com', '*.doubleclick.net'];
const noGoogle = { launchOptions: { args: [`--host-resolver-rules=${GOOGLE.map((h) => `MAP ${h} ~NOTFOUND`).join(', ')}`] } };
const iphone = (name: 'iPhone 13' | 'iPhone 15') => ({
  ...devices[name],
  ...(iphoneEngine === 'chromium-emulation' ? { browserName: 'chromium' as const, ...noGoogle } : { proxy: { server: 'http://127.0.0.1:9', bypass: 'localhost,127.0.0.1' } }),
});

// E2E_DEVICES=pr (pull-request CI): desktop + pixel-7 + degradation only. The iPhone projects are
// Chromium with an iPhone descriptor in CI too, so they run in the weekly full matrix (e2e-full.yml).
const prSubset = process.env.E2E_DEVICES === 'pr';
const DEVICE_SPECS = /device\.spec\.ts/;

export default defineConfig({
  testDir: './e2e/specs',
  outputDir: './.omc/artifacts/e2e-results',
  // One worker: all specs share one Redis queue, one IP bucket and one stub server (plan: rate limits off-Vercel).
  workers: 1,
  fullyParallel: false,
  forbidOnly: true,
  // One retry in CI absorbs runner hiccups; a test that fails twice is a real failure.
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 8_000 },
  reporter: [['list'], ['json', { outputFile: '.omc/artifacts/e2e-results.json' }]],
  globalSetup: './e2e/global-setup.ts',
  use: { baseURL: MAIN_URL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    {
      name: 'desktop',
      testIgnore: [DEVICE_SPECS, /perf\.spec\.ts/, /degradation\.spec\.ts/],
      use: { ...devices['Desktop Chrome'], ...noGoogle, viewport: { width: 1440, height: 900 } },
    },
    ...(prSubset
      ? []
      : [
          { name: 'iphone-13', testMatch: DEVICE_SPECS, use: iphone('iPhone 13') },
          { name: 'iphone-15', testMatch: DEVICE_SPECS, use: iphone('iPhone 15') },
        ]),
    { name: 'pixel-7', testMatch: [DEVICE_SPECS, /perf\.spec\.ts/], use: { ...devices['Pixel 7'], ...noGoogle } },
    {
      name: 'degradation',
      testMatch: /degradation\.spec\.ts/,
      dependencies: prSubset ? ['desktop', 'pixel-7'] : ['desktop', 'iphone-13', 'iphone-15', 'pixel-7'],
      use: { ...devices['Desktop Chrome'], ...noGoogle, viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: [
    {
      command: 'npx tsx e2e/servers/redis.ts',
      url: `${REDIS_CTRL_URL}/health`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: 'npx tsx scripts/stub-channels.ts',
      url: `${STUB_URL}/__deliveries`,
      env: { PORT: '4010' },
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: 'npx next start -p 3000',
      url: MAIN_URL,
      env: mainServerEnv,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'npx next start -p 3001',
      url: NOREDIS_URL,
      env: noRedisServerEnv,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
