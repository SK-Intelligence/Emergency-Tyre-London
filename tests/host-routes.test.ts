// Host consolidation rules in next.config.ts, compiled with Next's own route builder
// (next/dist/compiled/path-to-regexp via buildCustomRoute, the regex that lands in routes-manifest)
// and matched the way Next matches `has: host` (new RegExp(`^${value}$`)).
import { describe, expect, it } from 'vitest';
import nextConfig from '@/next.config';
import { site } from '@/lib/config';
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { buildCustomRoute } = require('next/dist/lib/build-custom-route') as {
  buildCustomRoute: (type: string, route: object, restricted?: string[]) => { regex: string };
};

type HostRule = { source: string; has?: Array<{ type: string; value?: string }>; destination?: string };
const hostOf = (r: HostRule) => r.has?.find((h) => h.type === 'host')?.value;
const hostMatches = (r: HostRule, host: string) => new RegExp(`^${hostOf(r)}$`).test(host);

const ALIAS = new URL(site.templateBaseUrl).host;

describe('alias 308 (production alias -> custom domain)', async () => {
  const redirects = (await nextConfig.redirects!()) as HostRule[];
  const rule = redirects.find((r) => r.destination === `${site.domain}/:path`)!;
  const re = new RegExp(buildCustomRoute('redirect', rule, ['/_next']).regex);

  it('is host-conditional on the escaped alias and points at the custom domain', () => {
    expect(rule).toBeDefined();
    expect(ALIAS).toBe('emergency-tyre-london.vercel.app');
    expect(hostOf(rule)).toBe('emergency-tyre-london\\.vercel\\.app');
    expect(hostMatches(rule, ALIAS)).toBe(true);
    for (const h of ['emergencytyrelondon.co.uk', 'emergency-tyre-londonXvercel.app', 'etl-abc.vercel.app', 'localhost:3000'])
      expect(hostMatches(rule, h), h).toBe(false);
    expect(rule.destination).toBe('https://emergencytyrelondon.co.uk/:path');
    expect((rule as { permanent?: boolean }).permanent).toBe(true);
  });

  it.each(['q', 'q/abc/confirm', 'api/health', 'api/queue/abc', 'api/queue/abc/called', '_next/static/x.js', '_vercel/insights/script.js'])(
    'excludes /%s',
    (p) => expect(re.test(`/${p}`)).toBe(false),
  );

  it.each(['', 'services', 'call-me-back', 'robots.txt', 'sitemap.xml', 'opengraph-image', 'mobile-tyre-fitting/croydon'])(
    'redirects /%s',
    (p) => expect(re.test(`/${p}`)).toBe(true),
  );
});

describe('noindex on non-canonical *.vercel.app hosts', async () => {
  const headers = (await nextConfig.headers!()) as Array<HostRule & { headers: Array<{ key: string; value: string }> }>;
  const rule = headers.find((r) => r.headers.some((h) => h.key === 'X-Robots-Tag' && h.value === 'noindex') && hostOf(r) !== undefined)!;

  it('sends X-Robots-Tag noindex', () => {
    expect(rule).toBeDefined();
    expect(rule.headers).toEqual([{ key: 'X-Robots-Tag', value: 'noindex' }]);
    expect(new RegExp(buildCustomRoute('header', rule).regex).test('/anything/at/all')).toBe(true);
  });

  it.each(['etl-abc.vercel.app', 'emergency-tyre-london-git-main-x.vercel.app', 'emergency-tyre-london-abc123-team.vercel.app'])(
    'matches %s',
    (h) => expect(hostMatches(rule, h)).toBe(true),
  );

  it.each([ALIAS, 'emergencytyrelondon.co.uk', 'www.emergencytyrelondon.co.uk', 'localhost:3000', 'vercel.app.evil.com'])(
    'does not match %s',
    (h) => expect(hostMatches(rule, h)).toBe(false),
  );
});
