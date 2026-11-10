import type { NextConfig } from 'next';
import { isIndexable } from './lib/config';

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
      "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
  },
  // Not indexable (placeholder data / preview): keep every response out of search engines.
  ...(isIndexable() ? [] : [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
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
      { source: '/api/queue/:id/:action', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },
    ];
  },
  async redirects() {
    // /emergency-tyre has no page of its own; 308 to the M25 hub.
    return [{ source: '/emergency-tyre', destination: '/emergency-tyre/m25', permanent: true }];
  },
};

export default nextConfig;
