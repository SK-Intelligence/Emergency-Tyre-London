import type { Thing, WithContext } from 'schema-dts';
import { site } from './config';
import { siteUrl } from './seo';

/** Serialise for an inline <script>: escape "<" so "</script>" can never break out. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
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
