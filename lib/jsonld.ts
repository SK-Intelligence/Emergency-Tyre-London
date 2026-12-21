import { pricesPage } from '@/content/pages';
import type { Thing, WithContext } from 'schema-dts';
import { motorwayServiceAreas, PLACEHOLDER_PHONE, type ServiceArea, site } from './config';
import { areas } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { services } from '@/content/services';
import type { PriceRow } from '@/content/types';
import type { PageType } from './page-types';
import { aboutMeta, areaPath, areasIndexMeta, contactMeta, m25IndexMeta, m25Path, pageMeta, servicePath, servicesIndexMeta } from './routes';
import { siteUrl } from './seo';

export { PAGE_TYPES, type PageType } from './page-types';

/** Serialise for an inline <script>: escape "<" so "</script>" can never break out. */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/** Service name from the page title ("Mobile Puncture Repair London | BS AU 159, 24/7" -> before " | "). */
export const serviceName = (title: string): string => title.split(' | ')[0].replace(/^Affordable\s+/, '').trim(); // the marketing prefix is not part of the service's name

/** Kind of service without the place ("Mobile Puncture Repair London" -> "Mobile Puncture Repair"); areaServed carries the place. */
export const serviceType = (title: string): string =>
  serviceName(title).replace(/\s*\bLondon\b\s*/g, ' ').trim();

/** "£min–£max" from the /prices figures, only when every row is owner-confirmed AND jsonLdEligible (placeholders never are). */
export function priceRange(rows: ReadonlyArray<PriceRow>): string | undefined {
  if (!rows.length || !rows.every((r) => r.ownerConfirmed && r.jsonLdEligible)) return undefined;
  const nums = rows.map((r) => Number(r.from.replace(/[^\d.]/g, ''))).filter((n) => Number.isFinite(n) && n > 0);
  if (nums.length !== rows.length) return undefined;
  return `£${Math.min(...nums)}–£${Math.max(...nums)}`;
}

/** The facts siteJsonLd reads (site in production; fixtures in tests). */
export type SchemaFacts = {
  name: string;
  phone: { e164: string };
  serviceAreas: ReadonlyArray<ServiceArea>;
  sameAs: readonly string[];
  legalName: string | null;
  companyNo: string | null;
  trust: { tyresFromGbp: number | null };
};

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const OPEN_24_7 = { '@type': 'OpeningHoursSpecification', dayOfWeek: DAYS, opens: '00:00', closes: '23:59' };

/**
 * Boroughs, districts and regions with a Wikidata id are AdministrativeArea (sameAs the Wikidata item);
 * corridors and informal regions (North London...) are Place.
 */
export const areaServedNode = (a: ServiceArea) => ({
  '@type': a.kind === 'borough' || a.kind === 'district' || (a.kind === 'region' && a.wikidata) ? 'AdministrativeArea' : 'Place',
  name: a.name,
  ...(a.wikidata && { sameAs: `https://www.wikidata.org/wiki/${a.wikidata}` }),
});

/** One Service per services page, @id shared with that page's own Service node. No prices (not confirmed by the owner). */
export function serviceCatalog(url: string) {
  return {
    '@type': 'OfferCatalog',
    name: 'Tyre services',
    itemListElement: services.map((s) => ({
      '@type': 'Offer',
      itemOffered: {
        '@type': 'Service',
        '@id': `${url}/services/${s.slug}#service`,
        name: serviceName(s.title),
        serviceType: serviceType(s.title),
        url: `${url}/services/${s.slug}`,
      },
    })),
  };
}

/**
 * @graph of WebSite + the business (TireShop). Facts appear only when real:
 * no telephone or contactPoint while it is the placeholder, sameAs/legalName/identifier only when set; priceRange from owner-final (jsonLdEligible) price rows, else "From £X" from site.trust.tyresFromGbp (owner-confirmed); never placeholders.
 * Never an address, postcode or geo (service-area business; customers do not visit), a rating or reviews.
 */
export function siteJsonLd(facts: SchemaFacts = site, priceRows: ReadonlyArray<PriceRow> = pricesPage.rows): WithContext<Thing> {
  const url = siteUrl();
  const from = facts.trust.tyresFromGbp;
  // Owner-final /prices range wins; otherwise the owner-confirmed floor price (site.trust.tyresFromGbp), e.g. "From £80".
  const priceRangeText = priceRange(priceRows) ?? (from ? `From £${from}` : undefined);
  const realPhone = facts.phone.e164 !== PLACEHOLDER_PHONE.e164;
  const business = {
    '@type': 'TireShop',
    '@id': `${url}/#business`,
    name: facts.name,
    url,
    logo: `${url}/logo.png`,
    image: `${url}/opengraph-image`,
    ...(realPhone && { telephone: facts.phone.e164 }),
    ...(facts.legalName && { legalName: facts.legalName }),
    ...(facts.companyNo && {
      identifier: { '@type': 'PropertyValue', name: 'Company number', value: facts.companyNo },
    }),
    ...(facts.sameAs.length > 0 && { sameAs: [...facts.sameAs] }),
    ...(priceRangeText && { priceRange: priceRangeText }),
    areaServed: facts.serviceAreas.map(areaServedNode),
    ...(realPhone && {
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: facts.phone.e164,
        contactType: 'customer service',
        areaServed: 'GB',
        availableLanguage: 'en',
        hoursAvailable: OPEN_24_7,
      },
    }),
    openingHoursSpecification: OPEN_24_7,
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

const HUBS = [areasIndexMeta.path, servicesIndexMeta.path, m25IndexMeta.path];

export function pageType(path: string): PageType {
  if (HUBS.includes(path)) return 'CollectionPage';
  if (path === aboutMeta.path) return 'AboutPage';
  if (path === contactMeta.path) return 'ContactPage';
  return 'WebPage';
}

/** Absolute page URL; home is the bare origin, the same as the canonical and the breadcrumb root. */
const absUrl = (base: string, path: string) => `${base}${path === '/' ? '' : path}`;

/** The links each hub renders, in render order (beyondLondonAreas are plain text with no page, so not listed). */
function hubItems(path: string): ReadonlyArray<{ name: string; path: string }> {
  if (path === areasIndexMeta.path)
    return [...areas.filter((a) => a.kind === 'hub'), ...areas.filter((a) => a.kind !== 'hub')].map((a) => ({
      name: `Mobile tyre fitting in ${a.name}`,
      path: areaPath(a.slug),
    }));
  if (path === servicesIndexMeta.path) return services.map((s) => ({ name: s.h1, path: servicePath(s.slug) }));
  if (path === m25IndexMeta.path) return m25Ranges.map((r) => ({ name: `${r.name}: ${r.routeLabel}`, path: m25Path(r.slug) }));
  return [];
}

/** The page's own Service node (service, area and M25 range pages), or undefined. Never offers, prices, address or geo. */
function pageService(base: string, path: string, pageUrl: string): Record<string, unknown> | undefined {
  const node = (name: string, type: string, areaServed: unknown) => ({
    '@type': 'Service',
    '@id': `${pageUrl}#service`,
    name,
    serviceType: type,
    url: pageUrl,
    provider: { '@id': `${base}/#business` },
    ...(areaServed === undefined ? {} : { areaServed }),
  });
  const svc = services.find((s) => servicePath(s.slug) === path);
  if (svc) {
    const motorwayAreas = svc.slug === 'm4-emergency-tyre-fitting' ? [motorwayServiceAreas.m4]
      : svc.slug === 'motorway-m25-callout' ? Object.values(motorwayServiceAreas)
        : site.serviceAreas.filter((a) => a.gbp);
    return node(
      serviceName(svc.title),
      serviceType(svc.title),
      svc.offeringOnly?.areaServed === false ? undefined : motorwayAreas.map(areaServedNode),
    );
  }
  const area = areas.find((a) => areaPath(a.slug) === path);
  if (area) {
    const known = site.serviceAreas.find((a) => a.name === area.name);
    return node(
      `Mobile tyre fitting in ${area.name}`,
      'Mobile tyre fitting',
      known ? areaServedNode(known) : { '@type': area.kind === 'corridor' ? 'Place' : 'AdministrativeArea', name: area.name },
    );
  }
  const range = m25Ranges.find((r) => m25Path(r.slug) === path);
  if (range) return node(`Emergency tyre fitting on the M25, ${range.routeLabel}`, 'Emergency tyre fitting', { '@type': 'Place', name: `M25 ${range.routeLabel}` });
  return undefined;
}

/**
 * Page-level @graph: one *Page node (type by pageType) that is part of #website and about #business, plus the
 * page's Service on service/area/M25 pages (same @id as the catalog entry on service pages) and an ItemList on hubs.
 * dateModified only from the page's own updatedOn (the date UpdatedOn shows), never the checkedOn fallback.
 */
export function pageJsonLd(path: string): WithContext<Thing> {
  const base = siteUrl();
  const meta = pageMeta(path);
  const url = absUrl(base, path);
  const type = pageType(path);
  const service = pageService(base, path, url);
  const items = hubItems(path);
  const mainEntity =
    type === 'CollectionPage'
      ? {
          '@type': 'ItemList',
          itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: absUrl(base, it.path) })),
        }
      : service
        ? { '@id': service['@id'] }
        : path === '/' || type === 'AboutPage' || type === 'ContactPage'
          ? { '@id': `${base}/#business` }
          : undefined;
  const page = {
    '@type': type,
    '@id': `${path === '/' ? `${base}/` : url}#webpage`,
    url,
    name: meta.title,
    description: meta.description,
    inLanguage: 'en-GB',
    isPartOf: { '@id': `${base}/#website` },
    about: { '@id': `${base}/#business` },
    ...(meta.updatedOn && { dateModified: meta.updatedOn }),
    ...(mainEntity && { mainEntity }),
  };
  return {
    '@context': 'https://schema.org',
    '@graph': service ? [page, service] : [page],
  } as unknown as WithContext<Thing>;
}
