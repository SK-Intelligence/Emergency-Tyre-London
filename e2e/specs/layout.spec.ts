// AC12 evidence (D6): replaces verify-pages. Every sitemap URL + /call-me-back at 360/390/430/1440.
import { mkdirSync } from 'node:fs';
import { test, expect } from '../fixtures/test';
import { sitemapPaths } from '../helpers/pages';

const SIZES = [
  { w: 360, h: 780 },
  { w: 390, h: 844 },
  { w: 430, h: 932 },
  { w: 1440, h: 900 },
] as const;
const SHOTS = '.omc/artifacts/screens';
const slug = (p: string) => (p === '/' ? 'home' : p.slice(1).replace(/\//g, '_'));

test.describe.configure({ timeout: 300_000 });

test('every page is layout-clean at 360, 390, 430 and 1440', async ({ page, request }) => {
  mkdirSync(SHOTS, { recursive: true });
  const paths = [...(await sitemapPaths(request)), '/call-me-back'];
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  let cur = '';
  page.on('console', (m) => m.type() === 'error' && errors.push(`${cur} console: ${m.text()}`));

  const problems: string[] = [];
  for (const { w, h } of SIZES) {
    await page.setViewportSize({ width: w, height: h });
    for (const p of paths) {
      cur = `${p}@${w}`;
      const r = await page.goto(p, { waitUntil: 'load' });
      if (r?.status() !== 200) {
        problems.push(`${cur}: HTTP ${r?.status()}`);
        continue;
      }
      // force lazy images eager + scroll end to end, then wait for decode
      await page.evaluate(async () => {
        document.querySelectorAll('img[loading="lazy"]').forEach((i) => ((i as HTMLImageElement).loading = 'eager'));
        for (let y = 0; y < document.body.scrollHeight; y += 600) {
          window.scrollTo(0, y);
          await new Promise((r) => setTimeout(r, 20));
        }
        window.scrollTo(0, 0);
      });
      const res = await page.evaluate(async () => {
        const out: string[] = [];
        const de = document.documentElement;
        if (de.scrollWidth > de.clientWidth + 1) {
          const scrolls = (el: Element) => {
            for (let n: Element | null = el.parentElement; n; n = n.parentElement) {
              const o = getComputedStyle(n).overflowX;
              if (o === 'auto' || o === 'scroll' || o === 'hidden') return true;
            }
            return false;
          };
          const off = [...document.querySelectorAll('body *')].find((e) => {
            const r = e.getBoundingClientRect();
            return r.right > de.clientWidth + 1 && r.width > 0 && !scrolls(e);
          });
          out.push(`horizontal scroll (${de.scrollWidth} > ${de.clientWidth}), offender: ${off ? off.tagName + '.' + String(off.className).slice(0, 60) : 'unknown'}`);
        }
        const h1 = document.querySelectorAll('h1').length;
        if (h1 !== 1) out.push(`${h1} h1`);
        for (const img of document.querySelectorAll('img')) {
          if (!img.hasAttribute('alt')) out.push(`img without alt: ${img.src.slice(-50)}`);
          if (img.complete === false || img.naturalWidth === 0) {
            try {
              await img.decode();
            } catch {
              out.push(`image failed to decode: ${img.src.slice(-50)}`);
            }
          }
        }
        for (const a of document.querySelectorAll('a[href^="#"]')) {
          const id = a.getAttribute('href')!.slice(1);
          if (id && !document.getElementById(id)) out.push(`dead anchor #${id}`);
        }
        return out;
      });
      for (const x of res) problems.push(`${cur}: ${x}`);
      await page.screenshot({ path: `${SHOTS}/${slug(p)}-${w}.png`, fullPage: true });
    }
  }
  expect(errors, 'console / page errors').toEqual([]);
  expect(problems).toEqual([]);
});

test('home tap targets in the first viewport are at least 48x48 on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const bad = await page.evaluate(() => {
    const vh = window.innerHeight;
    const els = [...document.querySelectorAll<HTMLElement>('a[href], button, [role=button], summary')].filter((e) => {
      const r = e.getBoundingClientRect();
      const cs = getComputedStyle(e);
      return r.width > 0 && r.height > 0 && r.top < vh && r.bottom > 0 && cs.visibility !== 'hidden' && !e.closest('[aria-hidden=true]') && e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true });
    });
    const out: string[] = [];
    const label = (e: HTMLElement) => `${e.tagName.toLowerCase()} "${(e.textContent ?? '').trim().slice(0, 30)}"`;
    for (const e of els) {
      const r = e.getBoundingClientRect();
      if (r.width < 47.5 || r.height < 47.5) out.push(`${label(e)} is ${Math.round(r.width)}x${Math.round(r.height)}`);
    }
    return out;
  });
  expect(bad).toEqual([]);
});
