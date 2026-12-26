import type { NextConfig } from 'next';
import { isIndexable, site } from './lib/config';

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  // Report-only first: watch for violations before enforcing.
  {
    key: 'Content-Security-Policy-Report-Only',
    value:
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tile.openstreetmap.org; connect-src 'self'; frame-ancestors 'none'; form-action 'self' https://wa.me https://api.whatsapp.com; base-uri 'none'",
  },
  // Not indexable (placeholder data / preview): keep every response out of search engines.
  ...(isIndexable() ? [] : [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
];

const escapeHost = (h: string) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const aliasHost = new URL(site.templateBaseUrl).host; // emergency-tyre-london.vercel.app
const aliasHostRe = escapeHost(aliasHost);
const projectPrefixRe = escapeHost(aliasHost.replace(/\.vercel\.app$/, ''));

/**
 * Production alias -> custom domain, 308. Excluded so they stay same-origin on the alias: /q (the
 * WhatsApp template button URLs point there, plan D3), /api, /_next and /_vercel (assets and analytics).
 */
const aliasRedirect = {
  source: '/:path((?!q/|q$|api/|_next/|_vercel/).*)',
  has: [{ type: 'host' as const, value: aliasHostRe }],
  destination: `${site.domain}/:path`,
  permanent: true,
};

/** Per-deployment and branch URLs (any *.vercel.app host except the alias) are never indexed. */
const nonCanonicalHostRe = `(?!${projectPrefixRe}\\.).*\\.vercel\\.app`;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // next/image users only (OurTeam, BlowoutGallery, the page-type heroes). The home hero is a pre-encoded static <picture>.
  images: {
    // WebP only: an on-demand AVIF encode (sharp/libheif) can hang and never time out, and the
    // optimiser makes every later request for that image wait on it (main gate, run 48368396694).
    formats: ['image/webp'],
    deviceSizes: [390, 640, 768, 1024, 1280, 1600],
    imageSizes: [72, 96, 160, 240, 320, 480],
  },
  // Inlined at build time for /api/health (lib/health.ts): deploy.yml builds with the commit the
  // Quality gate checked, since Vercel CLI deploys have no VERCEL_GIT_COMMIT_SHA. Empty locally.
  env: { APP_COMMIT_SHA: process.env.APP_COMMIT_SHA ?? '' },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/q/:path*', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },
      // Always noindex, even once the site is indexable (robots.txt no longer blocks these paths).
      { source: '/q/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      { source: '/call-me-back/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      // Private "send us your pin" page (PR-C): never indexed, not in allPages (no GA).
      { source: '/send-location', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      // Live tracking (signed, per job): never indexed, and no referrer so the capability URL never reaches Google
      // via a same-origin Referer; the Leaflet tile layer sets referrerPolicy 'origin' for OpenStreetMap.
      { source: '/drive/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Referrer-Policy', value: 'no-referrer' }] },
      { source: '/track/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Referrer-Policy', value: 'no-referrer' }] },
      { source: '/api/queue/:id/:action', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },
      {
        source: '/:path*',
        has: [{ type: 'host', value: nonCanonicalHostRe }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex' }],
      },
    ];
  },
  async redirects() {
    // /emergency-tyre has no page of its own; 308 to the M25 hub.
    // /review -> the GBP review form, 307. Exactly site.gbp.reviewUrl: no host allowlist, because google.com/url is an open
    // redirect (tests/review-redirect.test.ts pins the literal).
    const review = site.gbp?.reviewUrl ? [{ source: '/review', destination: site.gbp.reviewUrl, permanent: false }] : [];
    return [aliasRedirect, { source: '/emergency-tyre', destination: '/emergency-tyre/m25', permanent: true },
      // Retired 2026-12-21: the owner does not do truck or HGV work.
      { source: '/services/truck-hgv-tyres', destination: '/services/van-tyres', permanent: true },
      // Retired 2026-12-23: emergency work only, no booked appointments (owner).
      { source: '/services/booked-mobile-tyre-fitting', destination: '/services/24-7-emergency-tyre-fitting', permanent: true }, ...review];
  },
};

export default nextConfig;
