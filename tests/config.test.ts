import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GO_LIVE_REQUIRED, indexableFor, isIndexable, site } from '@/lib/config';

describe('indexableFor truth table (plan D7)', () => {
  const cases: Array<[string, boolean, { VERCEL_ENV?: string; NEXT_PUBLIC_SITE_LIVE?: string }, boolean]> = [
    ['local, not live, no override', false, {}, false],
    ['local, live', true, {}, true],
    ['local, not live, override=1', false, { NEXT_PUBLIC_SITE_LIVE: '1' }, true],
    ['local, not live, override=0', false, { NEXT_PUBLIC_SITE_LIVE: '0' }, false],
    ['preview, live', true, { VERCEL_ENV: 'preview' }, false],
    ['preview, not live, override=1', false, { VERCEL_ENV: 'preview', NEXT_PUBLIC_SITE_LIVE: '1' }, false],
    ['preview, live, override=1', true, { VERCEL_ENV: 'preview', NEXT_PUBLIC_SITE_LIVE: '1' }, false],
    ['production, not live', false, { VERCEL_ENV: 'production' }, false],
    ['production, not live, override=1', false, { VERCEL_ENV: 'production', NEXT_PUBLIC_SITE_LIVE: '1' }, false],
    ['production, live', true, { VERCEL_ENV: 'production' }, true],
    ['development env, live', true, { VERCEL_ENV: 'development' }, false],
  ];
  it.each(cases)('%s', (_n, live, env, expected) => {
    expect(indexableFor(live, env)).toBe(expected);
  });
});

describe('isIndexable() reads process.env', () => {
  afterEach(() => vi.unstubAllEnvs());
  it('is false by default (placeholder data, siteLive:false)', () => {
    vi.stubEnv('VERCEL_ENV', '');
    vi.stubEnv('NEXT_PUBLIC_SITE_LIVE', '');
    expect(site.siteLive).toBe(false);
    expect(isIndexable()).toBe(false);
  });
  it('honours the local override only off-Vercel', () => {
    vi.stubEnv('VERCEL_ENV', '');
    vi.stubEnv('NEXT_PUBLIC_SITE_LIVE', '1');
    expect(isIndexable()).toBe(true);
    vi.stubEnv('VERCEL_ENV', 'preview');
    expect(isIndexable()).toBe(false);
    vi.stubEnv('VERCEL_ENV', 'production');
    expect(isIndexable()).toBe(false);
  });
});

describe('config shape', () => {
  it('go-live required fields are name / phone / domain only', () => {
    expect([...GO_LIVE_REQUIRED]).toEqual(['name', 'phone', 'domain']);
  });
  it('optional fields default to hidden (null / empty)', () => {
    expect(site.whatsappDisplay).toBeNull();
    expect(site.companyNo).toBeNull();
    expect(site.registeredAddress).toBeNull();
    expect(site.dispatcher.name).toBeNull();
    expect(site.rating).toBeNull();
    expect(site.reviews).toHaveLength(0);
  });
  it('queue defaults match the plan', () => {
    expect(site.queue).toMatchObject({
      baseSec: 120, perAheadSec: 180, maxCountdownSec: 900, escalateAfterSec: 120,
      requestTtlMin: 60, staleAfterMin: 20, pollIntervalSec: 10, pollAfterDeadlineSec: 30,
      pollMaxSec: 1200, staleDataSec: 60, staleFailedPolls: 3, redisTimeoutMs: 1500,
      serverBudgetMs: 7000, clientAttemptTimeoutMs: 10000,
    });
    expect(site.queue.clientAttemptTimeoutMs).toBeGreaterThan(site.queue.serverBudgetMs);
  });
  it('template base URL is the stable vercel.app alias, not the custom domain', () => {
    expect(site.templateBaseUrl).toBe('https://emergency-tyre-london.vercel.app');
  });
});

function walk(dir: string, out: string[] = []): string[] {
  for (const e of readdirSync(dir)) {
    if (['node_modules', '.next', '.omc', '.git', 'tests', 'e2e'].includes(e)) continue;
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|mjs|js)$/.test(e)) out.push(p);
  }
  return out;
}

describe('only lib/config.ts decides indexability', () => {
  const root = process.cwd();
  const files = walk(root).filter((f) => !f.endsWith(join('lib', 'config.ts')) && !f.endsWith('vitest.config.ts'));
  // Test tooling may mention the env override: the plan has the local Lighthouse/e2e build set it. App code may not.
  const TOOLING = [join('scripts', 'lighthouse.mjs'), 'playwright.config.ts'];
  it('no other file reads siteLive or NEXT_PUBLIC_SITE_LIVE (test tooling exempt)', () => {
    const offenders = files.filter((f) => !TOOLING.some((t) => f.endsWith(t))).filter((f) => /\bsiteLive\b|NEXT_PUBLIC_SITE_LIVE/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
  it('VERCEL_ENV is read only by lib/config.ts and lib/seo.ts (site URL override)', () => {
    const offenders = files
      .filter((f) => /VERCEL_ENV/.test(readFileSync(f, 'utf8')))
      .map((f) => f.slice(root.length + 1))
      .filter((f) => f !== join('lib', 'seo.ts'));
    expect(offenders).toEqual([]);
  });
});
