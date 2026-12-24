import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { AI_REFERRAL_SCRIPT, CLICK_BEACON_SCRIPT, CONSENT_SEEN_SCRIPT, VISIT_SOURCE_SCRIPT } from '@/lib/beacon-script';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { StickyCallBar } from '@/components/layout/StickyCallBar';
import { GoogleMeasurement, MeasurementBoundary } from '@/components/measurement/GoogleMeasurement';
import { googleDestinations } from '@/lib/google-measurement';
import { FOOTER_SLOT_ID } from '@/lib/measurement-gate';
import { allPages, homeMeta } from '@/lib/routes';
import { JsonLd } from '@/components/seo/JsonLd';
import { isIndexable, site } from '@/lib/config';
import { siteJsonLd } from '@/lib/jsonld';
import { robotsMeta, siteUrl } from '@/lib/seo';
import './globals.css';

// Two weights only: 400 body, 800 headings/buttons/digits. Self-hosted (OFL, app/fonts/OFL.txt): no build-time font fetch.
const archivo = localFont({
  src: [{ path: './fonts/Archivo-latin-variable.woff2', style: 'normal', weight: '400 800' }],
  display: 'swap',
  adjustFontFallback: 'Arial',
  variable: '--font-archivo',
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `Emergency Mobile Tyre Fitting London | ${site.name}`,
    template: `%s | ${site.name}`,
  },
  description: homeMeta.description,
  robots: robotsMeta(),
  formatDetection: { telephone: false },
  // Search console verification meta, only when a token is set (DNS verification is preferred).
  ...(site.verification && {
    verification: {
      google: site.verification.google,
      ...(site.verification.bing && { other: { 'msvalidate.01': site.verification.bing } }),
    },
  }),
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#D7141A',
  // Android Chrome: the on-screen keyboard resizes the layout viewport instead of covering the sheet footer.
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const measurementEnabled = isIndexable() && googleDestinations(site.analytics).length > 0;

  return (
    <html lang="en-GB" className={archivo.variable}>
      <head>
        {measurementEnabled ? <script dangerouslySetInnerHTML={{ __html: CONSENT_SEEN_SCRIPT }} /> : null}
      </head>
      <body>
        <JsonLd data={siteJsonLd()} />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3 focus:font-extrabold"
        >
          Skip to content
        </a>
        <Header />
        {measurementEnabled ? <GoogleMeasurement settings={site.analytics} businessPhone={site.phone.e164} gbp={site.gbp} publicPaths={allPages.map((page) => page.path)} canonicalOrigin={site.domain} /> : null}
        {measurementEnabled ? <MeasurementBoundary publicPaths={allPages.map((page) => page.path)}>{children}</MeasurementBoundary> : children}
        <Footer>
          {measurementEnabled ? <div id={FOOTER_SLOT_ID} /> : null}
        </Footer>
        <StickyCallBar />
        {/* Inline (~0.4 kB): adds no JS chunk. Counts tel:/WhatsApp taps via sendBeacon (plan L5). */}
        <script dangerouslySetInnerHTML={{ __html: `${VISIT_SOURCE_SCRIPT};${CLICK_BEACON_SCRIPT}` }} />
        {/* Inline (<0.6 kB): one beacon per page load when the referrer is a known AI assistant (plan L3). */}
        <script dangerouslySetInnerHTML={{ __html: AI_REFERRAL_SCRIPT }} />
      </body>
    </html>
  );
}
