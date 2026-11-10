import type { Page } from '@playwright/test';

/**
 * Engine-independent keyboard emulation (plan §2a / Critic R2 #9): replaces window.visualViewport with a
 * controllable stub BEFORE any page script runs. Drive it with setKeyboard().
 */
export async function installVisualViewportStub(page: Page) {
  await page.addInitScript(() => {
    const target = new EventTarget();
    const stub: any = {
      width: window.innerWidth,
      height: window.innerHeight,
      offsetTop: 0,
      offsetLeft: 0,
      scale: 1,
      addEventListener: target.addEventListener.bind(target),
      removeEventListener: target.removeEventListener.bind(target),
      dispatchEvent: target.dispatchEvent.bind(target),
    };
    Object.defineProperty(window, 'visualViewport', { configurable: true, get: () => stub });
    (window as any).__vv = {
      set(height: number, offsetTop = 0) {
        stub.height = height;
        stub.offsetTop = offsetTop;
        target.dispatchEvent(new Event('resize'));
      },
    };
  });
}

/** Simulate the on-screen keyboard covering `kbPx` of the layout viewport (iOS behaviour: layout viewport unchanged). */
export const setKeyboard = (page: Page, kbPx: number) =>
  page.evaluate((kb) => (window as any).__vv.set(window.innerHeight - kb, 0), kbPx);
