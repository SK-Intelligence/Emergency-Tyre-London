// Prints "webkit" if WebKit can launch on this host, else "chromium-emulation". Run once by playwright.config.ts.
import { webkit } from 'playwright-core';
try {
  const b = await webkit.launch();
  await b.close();
  console.log('webkit');
} catch {
  console.log('chromium-emulation');
}
