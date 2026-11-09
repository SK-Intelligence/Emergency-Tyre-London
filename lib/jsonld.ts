import type { Thing, WithContext } from 'schema-dts';
import { site } from './config';
import { services } from '@/content/services';
import { siteUrl } from './seo';

/** Serialise for an inline <script>: escape "<" so "</script>" can never break out. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Service name from the page title ("Mobile Puncture Repair London | BS AU 159, 24/7" -> before " | "). */
export const serviceName = (title: string): string => title.split(' | ')[0].trim();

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
        serviceType: serviceName(s.title),
        url: `${url}/services/${s.slug}`,
      },
    })),
  };
}

/** TireShop + EmergencyService. No address (service-area business), no AggregateRating. */
export function siteJsonLd(): WithContext<Thing> {
  const url = siteUrl();
  return {
    '@context': 'https://schema.org',
    '@type': ['TireShop', 'EmergencyService'],
    '@id': `${url}/#business`,
    name: site.name,
    url,
    telephone: site.phone.e164,
    areaServed: site.areaServed.map((name) => ({ '@type': 'AdministrativeArea', name })),
    openingHoursSpecification: {
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ],
      opens: '00:00',
      closes: '23:59',
    },
    hasOfferCatalog: serviceCatalog(url),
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
