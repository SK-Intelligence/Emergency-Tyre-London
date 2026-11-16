import type { Thing, WithContext } from 'schema-dts';
import { PLACEHOLDER_PHONE, site } from './config';
import { pricesPage } from '@/content/pages';
import { services } from '@/content/services';
import type { PriceRow } from '@/content/types';
import { siteUrl } from './seo';

/** Serialise for an inline <script>: escape "<" so "</script>" can never break out. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Service name from the page title ("Mobile Puncture Repair London | BS AU 159, 24/7" -> before " | "). */
export const serviceName = (title: string): string => title.split(' | ')[0].trim();

/** Kind of service without the place ("Mobile Puncture Repair London" -> "Mobile Puncture Repair"); areaServed carries the place. */
export const serviceType = (title: string): string =>
  serviceName(title).replace(/\s*\bLondon\b\s*/g, ' ').trim();

/** "£min–£max" from the /prices figures, only once the owner has confirmed every row. */
export function priceRange(rows: ReadonlyArray<PriceRow>): string | undefined {
  if (!rows.length || !rows.every((r) => r.ownerConfirmed)) return undefined;
  const nums = rows.map((r) => Number(r.from.replace(/[^\d.]/g, ''))).filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length !== rows.length) return undefined;
  return `£${Math.min(...nums)}–£${Math.max(...nums)}`;
}

/** The facts siteJsonLd reads (site in production; fixtures in tests). */
export type SchemaFacts = {
  name: string;
  phone: { e164: string };
  areaServed: readonly string[];
  sameAs: readonly string[];
  legalName: string | null;
  companyNo: string | null;
};

/** One Service per services page. No prices (not confirmed by the owner). */
export function serviceCatalog(url: string) {
  return {
    '@type': 'OfferCatalog',
    name: 'Emergency tyre services',
    itemListElement: services.map((s) => ({
      '@type': 'Offer',
      itemOffered: {
        '@type': 'Service',
        name: serviceName(s.title),
        serviceType: serviceType(s.title),
        url: `${url}/services/${s.slug}`,
      },
    })),
  };
}

/**
 * @graph of WebSite + the business (TireShop + EmergencyService). Facts appear only when real:
 * no telephone while it is the placeholder, sameAs/legalName/identifier/priceRange only when set.
 * Never an address (service-area business), aggregateRating or review.
 */
export function siteJsonLd(facts: SchemaFacts = site, priceRows: ReadonlyArray<PriceRow> = pricesPage.rows): WithContext<Thing> {
  const url = siteUrl();
  const range = priceRange(priceRows);
  const business = {
    '@type': ['TireShop', 'EmergencyService'],
    '@id': `${url}/#business`,
    name: facts.name,
    url,
    logo: `${url}/logo.png`,
    image: `${url}/opengraph-image`,
    ...(facts.phone.e164 !== PLACEHOLDER_PHONE.e164 && { telephone: facts.phone.e164 }),
    ...(facts.legalName && { legalName: facts.legalName }),
    ...(facts.companyNo && {
      identifier: { '@type': 'PropertyValue', name: 'Company number', value: facts.companyNo },
    }),
    ...(facts.sameAs.length > 0 && { sameAs: [...facts.sameAs] }),
    ...(range && { priceRange: range }),
    areaServed: facts.areaServed.map((name) => ({ '@type': 'AdministrativeArea', name })),
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
      opens: '00:00',
      closes: '23:59',
    },
    hasOfferCatalog: serviceCatalog(url),
  };
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${url}/#website`,
        url,
        name: facts.name,
        inLanguage: 'en-GB',
        publisher: { '@id': `${url}/#business` },
      },
      business,
    ],
  } as unknown as WithContext<Thing>;
}

export function breadcrumbJsonLd(items: ReadonlyArray<{ name: string; path: string }>) {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: `${url}${it.path === '/' ? '' : it.path}`,
    })),
  };
}

/** Build from the same array that renders the visible FAQ. */
export function faqJsonLd(faqs: ReadonlyArray<{ q: string; a: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}
