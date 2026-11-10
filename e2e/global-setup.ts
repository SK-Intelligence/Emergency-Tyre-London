import { mkdirSync, writeFileSync } from 'node:fs';

/** Records which engine each project ran on (plan §8.3 / §8.9). The probe itself runs in playwright.config.ts. */
export default async function globalSetup() {
  const iphone = process.env.E2E_IPHONE_ENGINE ?? 'chromium-emulation';
  mkdirSync('.omc/artifacts', { recursive: true });
  writeFileSync(
    '.omc/artifacts/device-engines.json',
    JSON.stringify(
      {
        'iphone-13': { engine: iphone, descriptor: 'iPhone 13' },
        'iphone-15': { engine: iphone, descriptor: 'iPhone 15' },
        'pixel-7': { engine: 'chromium', descriptor: 'Pixel 7' },
        desktop: { engine: 'chromium', descriptor: 'Desktop Chrome 1440x900' },
        note:
          iphone === 'webkit'
            ? 'WebKit launched; iPhone projects ran on WebKit.'
            : 'WebKit cannot launch on this host (missing system libraries); iPhone projects ran on Chromium with the iPhone device descriptor. WebKit/Safari behaviour NOT verified; covered by the real-device GO-LIVE P0 check.',
      },
      null,
      2,
    ),
  );
}
