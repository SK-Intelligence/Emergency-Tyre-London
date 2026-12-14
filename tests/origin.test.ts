import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { site } from '@/lib/config';
import { isOriginAllowed } from '@/lib/origin';
import { resetEnv } from './helpers/env';

const h = (o: Record<string, string>) => new Headers(o);
const URL_ = 'https://app.example/api/callback';

describe('origin allowlist', () => {
  beforeEach(() => resetEnv());
  afterEach(() => resetEnv());

  it('accepts the request host with scheme from x-forwarded-proto', () => {
    expect(isOriginAllowed(h({ origin: 'https://shop.test', host: 'shop.test', 'x-forwarded-proto': 'https' }), 'http://internal/api')).toBe(true);
    // scheme mismatch: proxy says https, Origin claims http
    expect(isOriginAllowed(h({ origin: 'http://shop.test', host: 'shop.test', 'x-forwarded-proto': 'https' }), 'http://internal/api')).toBe(false);
  });

  it('falls back to the request URL protocol without x-forwarded-proto', () => {
    expect(isOriginAllowed(h({ origin: 'https://shop.test', host: 'shop.test' }), 'https://shop.test/api')).toBe(true);
    expect(isOriginAllowed(h({ origin: 'https://shop.test', host: 'shop.test' }), 'http://shop.test/api')).toBe(false);
  });

  it('allows localhost / 127.0.0.1 only when VERCEL_ENV is unset', () => {
    const local = h({ origin: 'http://localhost:3000', host: 'app.example' });
    expect(isOriginAllowed(local, URL_)).toBe(true);
    expect(isOriginAllowed(h({ origin: 'http://127.0.0.1:3001', host: 'x' }), URL_)).toBe(true);
    process.env.VERCEL_ENV = 'preview';
    expect(isOriginAllowed(local, URL_)).toBe(false);
    process.env.VERCEL_ENV = 'production';
    expect(isOriginAllowed(local, URL_)).toBe(false);
  });

  it('never allows https localhost lookalikes', () => {
    expect(isOriginAllowed(h({ origin: 'http://localhost.evil.test', host: 'x' }), URL_)).toBe(false);
  });

  it('accepts VERCEL_URL, VERCEL_BRANCH_URL, VERCEL_PROJECT_PRODUCTION_URL, site.domain and ALLOWED_ORIGINS', () => {
    process.env.VERCEL_ENV = 'preview';
    process.env.VERCEL_URL = 'etl-abc.vercel.app';
    process.env.VERCEL_BRANCH_URL = 'etl-git-main.vercel.app';
    process.env.VERCEL_PROJECT_PRODUCTION_URL = 'emergency-tyre-london.vercel.app';
    process.env.ALLOWED_ORIGINS = 'https://extra.test, http://localhost:3001';
    const ok = (o: string) => isOriginAllowed(h({ origin: o, host: 'internal' }), URL_);
    expect(ok('https://etl-abc.vercel.app')).toBe(true);
    expect(ok('https://etl-git-main.vercel.app')).toBe(true);
    expect(ok('https://emergency-tyre-london.vercel.app')).toBe(true);
    expect(ok(site.domain)).toBe(true);
    expect(ok('https://extra.test')).toBe(true);
    expect(ok('http://localhost:3001')).toBe(true); // explicitly listed
    expect(ok('http://localhost:3000')).toBe(false); // not listed, on Vercel
  });

  it('rejects foreign and "null" origins', () => {
    expect(isOriginAllowed(h({ origin: 'https://evil.test', host: 'shop.test' }), URL_)).toBe(false);
    expect(isOriginAllowed(h({ origin: 'null', host: 'shop.test' }), URL_)).toBe(false);
    expect(isOriginAllowed(h({ origin: 'javascript:alert(1)', host: 'shop.test' }), URL_)).toBe(false);
  });

  it('"null" Origin (no-referrer pages) is allowed only with Sec-Fetch-Site: same-origin', () => {
    expect(isOriginAllowed(h({ origin: 'null', host: 'shop.test', 'sec-fetch-site': 'same-origin' }), URL_)).toBe(true);
    expect(isOriginAllowed(h({ origin: 'null', host: 'shop.test', 'sec-fetch-site': 'cross-site' }), URL_)).toBe(false);
    expect(isOriginAllowed(h({ origin: 'null', host: 'shop.test', 'sec-fetch-site': 'same-site' }), URL_)).toBe(false);
    expect(isOriginAllowed(h({ origin: 'null', host: 'shop.test', 'sec-fetch-site': 'none' }), URL_)).toBe(false);
  });

  it('missing Origin is allowed only with Sec-Fetch-Site: same-origin', () => {
    expect(isOriginAllowed(h({ host: 'shop.test' }), URL_)).toBe(false);
    expect(isOriginAllowed(h({ host: 'shop.test', 'sec-fetch-site': 'cross-site' }), URL_)).toBe(false);
    expect(isOriginAllowed(h({ host: 'shop.test', 'sec-fetch-site': 'same-origin' }), URL_)).toBe(true);
  });
});
