import { areas, farTowns } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { areaPath, m25Path } from '@/lib/routes';
// Homepage copy that is not business fact. FAQ answers live in content/pages.ts (Lane D).
import { homeFaqs } from '@/content/pages';
import type { Faq } from '@/content/types';
import { claim } from '@/lib/claims';

export const HOME_FAQS: ReadonlyArray<Faq> = homeFaqs;

export const STEPS: ReadonlyArray<{ title: string; note: string }> = [
  { title: 'Call or chat', note: 'Under a minute' },
  { title: 'Price confirmed', note: 'Before we set off' },
  { title: 'Fitter sent', note: claim('dispatchMinutes', 'step') },
  { title: 'Fitted on the spot', note: 'Back on the road' },
];

// All coverage links come from the same data as the generated pages and sitemap.
const chip = (label: string, href: string) => ({ label, href });
export const HUB_CHIPS = areas.filter((a) => a.kind === 'hub').map((a) => chip(a.name, areaPath(a.slug)));
// Every other area in and around London (boroughs, districts, corridors such as the A406).
export const OTHER_AREA_CHIPS = areas.filter((a) => a.kind !== 'hub' && !a.county).map((a) => chip(a.name, areaPath(a.slug)));
export const FAR_TOWN_CHIPS = farTowns.map((a) => chip(a.name, areaPath(a.slug)));
export const M25_CHIPS = m25Ranges.map((r) => chip(r.name, m25Path(r.slug)));
export const AREA_CHIPS = [...HUB_CHIPS, ...OTHER_AREA_CHIPS, ...FAR_TOWN_CHIPS, ...M25_CHIPS];
