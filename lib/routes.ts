// Single route table for every indexable content page. sitemap.ts, the page files'
// generateMetadata and tests/seo.test.ts all read from here, so they cannot drift.
import { areas } from '@/content/areas';
import { checkedOn } from '@/content/factcheck';
import { m25Ranges } from '@/content/m25';
import { faqPage, pricesPage, safetyPage } from '@/content/pages';
import { services } from '@/content/services';
import { claim, teamMessageText } from './claims';
import { fromGbpNote, site } from './config';
import { aboutEnabled } from './registered-office';

/** updatedOn: optional ISO date of the last substantive edit (sitemap lastmod); falls back to checkedOn. */
export type PageMeta = { path: string; title: string; description: string; h1: string; updatedOn?: string };

const phone = site.phone.display;
const from = site.trust.tyresFromGbp;

/**
 * The last day something changed on every page at once: the phone number, on 20 November 2026.
 * Google kept showing the old number on pages whose own date was earlier. Move it only for a real change to every page.
 */
export const everyPageChangedOn = '2026-11-20';

/**
 * Sitemap lastModified: the page's own updatedOn, else the date the content was last reviewed (content/factcheck.ts),
 * and never before the last change to every page.
 */
export const pageLastModified = (p: Pick<PageMeta, 'updatedOn'>): Date => {
  const own = p.updatedOn ?? checkedOn;
  return new Date(own > everyPageChangedOn ? own : everyPageChangedOn);
};

export const homeMeta: PageMeta = {
  path: '/',
  title: `${from ? 'Affordable ' : ''}Emergency Tyre Fitting London | ${from ? `From £${from}, 24/7` : '24/7 Mobile Fitter'}`,
  updatedOn: '2026-12-20',
  description:
    `Flat or blown tyre in London, on the M25 or M4? We come to your vehicle 24/7 and fit where safe and lawful. ${from ? `Affordable tyres from £${from}. ` : ''}Call or message us.`,
  h1: 'Emergency tyre fitting in London, 24/7',
};

export const areasIndexMeta: PageMeta = {
  updatedOn: '2026-12-29',
  path: '/mobile-tyre-fitting',
  title: `${from ? 'Affordable Mobile Tyre Fitting London & M25' : 'Mobile Tyre Fitting in London and the M25'} | ${from ? `From £${from}` : 'Areas'}`,
  description: `Mobile tyre fitting at your vehicle around London, including suitable M25 and M4 locations where safe and lawful. ${fromGbpNote()}Call ${phone}.`,
  h1: 'Mobile tyre fitting: areas we cover in London, the M25 and nearby towns',
};

export const m25IndexMeta: PageMeta = {
  updatedOn: '2026-12-21',
  path: '/emergency-tyre/m25',
  title: `Flat Tyre on the M25 | ${from ? `Tyre Fitting From £${from}` : '24/7 Mobile Tyre Fitting'}`,
  description: `Flat tyre on the M25? We come to your vehicle, including suitable hard shoulders where fitting is safe and lawful. ${fromGbpNote()}Call ${phone}.`,
  h1: 'Flat tyre on the M25: fitting where you break down',
};

export const servicesIndexMeta: PageMeta = {
  updatedOn: '2026-12-21',
  path: '/services',
  title: 'Tyre Services London | Repair and Fitting',
  description: `24/7 mobile tyre fitting for punctures and blowouts in London, on the M25 and M4. Run-flats and vans too. ${from ? `Affordable tyres from £${from}. ` : ''}Call ${phone}.`,
  h1: 'Tyre services',
};

export const contactMeta: PageMeta = {
  updatedOn: '2026-12-13',
  path: '/contact',
  title: `Contact Us | Call or ${teamMessageText('label')}`,
  description: `Call ${phone} any time, day or night, or message the team. ${claim('personAnswers247', 'contactDescriptionTail')}`,
  h1: claim('personAnswers247', 'contactH1'),
};

export const aboutMeta: PageMeta = {
  path: '/about',
  title: `About ${site.name} | Registered Company`,
  description: `About ${site.name}, operated by ${site.legalName} (company ${site.companyNo}). Mobile tyre fitting in London. Call us.`,
  h1: `About ${site.name}`,
  updatedOn: '2026-12-20',
};

export const privacyMeta: PageMeta = {
  path: '/privacy',
  title: `Privacy notice | ${site.name}`,
  description: `How ${site.name} uses your details for callbacks, jobs and site measurement, who we share them with, how long we keep them and your rights.`,
  h1: 'Privacy notice',
  updatedOn: '2026-12-16',
};

export const guideMeta: PageMeta = {
  updatedOn: '2026-12-14',
  path: '/tyre-size-guide',
  title: 'How to Read Your Tyre Size | Load & Speed Guide',
  description:
    'What 205/55 R16 91V means: width, aspect ratio, rim, load index and speed rating, plus XL, run-flat, HL, M+S and DOT codes, with the standard tables.',
  h1: 'How to read your tyre size',
};

export const findSizeMeta: PageMeta = {
  updatedOn: '2026-12-17',
  path: '/find-my-tyre-size',
  title: 'Find Your Tyre Size | 3 Places to Look',
  description: `Three quick ways to find your tyre size: the tyre wall, the driver's door frame or handbook, or ${site.whatsappWaMe ? 'WhatsApp us a photo' : 'ask us on the phone'}. Then call ${phone}.`,
  h1: 'Find your tyre size',
};

export const areaPath = (slug: string) => `/mobile-tyre-fitting/${slug}`;
export const m25Path = (slug: string) => `/emergency-tyre/m25/${slug}`;
export const servicePath = (slug: string) => `/services/${slug}`;

export const allPages: ReadonlyArray<PageMeta> = [
  homeMeta,
  areasIndexMeta,
  ...areas.map((a) => ({ path: areaPath(a.slug), title: a.title, description: a.metaDescription, h1: a.h1, updatedOn: a.updatedOn })),
  m25IndexMeta,
  ...m25Ranges.map((r) => ({ path: m25Path(r.slug), title: r.title, description: r.metaDescription, h1: r.h1, updatedOn: r.updatedOn })),
  servicesIndexMeta,
  ...services.map((s) => ({ path: servicePath(s.slug), title: s.title, description: s.metaDescription, h1: s.h1, updatedOn: s.updatedOn })),
  ...[pricesPage, faqPage, safetyPage].map((p) => ({
    path: `/${p.slug}`,
    title: p.title,
    description: p.metaDescription,
    h1: p.h1,
    updatedOn: p.updatedOn,
  })),
  guideMeta,
  findSizeMeta,
  contactMeta,
  privacyMeta,
  ...(aboutEnabled() ? [aboutMeta] : []),
];

export function pageMeta(path: string): PageMeta {
  const p = allPages.find((x) => x.path === path);
  if (!p) throw new Error(`No page meta for ${path}`);
  return p;
}

/** Paths that must never appear in the sitemap. */
export const EXCLUDED_PREFIXES = ['/call-me-back', '/q/', '/drive/', '/track/', '/__preview', '/api/'] as const;

/**
 * Disallowed in robots.txt. /call-me-back, /q/, /drive/ and /track/ are NOT here on purpose: crawlers must be able
 * to fetch them to see their noindex meta + X-Robots-Tag (a disallowed URL can still be indexed
 * from links, without its noindex ever being read).
 */
export const ROBOTS_DISALLOW = ['/__preview', '/api/'] as const;
