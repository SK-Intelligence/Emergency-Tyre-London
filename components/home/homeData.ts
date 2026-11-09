// Homepage copy that is not business fact. FAQ answers live in content/pages.ts (Lane D).
import { homeFaqs } from '@/content/pages';
import type { Faq } from '@/content/types';
import { site } from '@/lib/config';

export const HOME_FAQS: ReadonlyArray<Faq> = homeFaqs;

export const STEPS: ReadonlyArray<{ title: string; note: string }> = [
  { title: 'Call or chat', note: 'Under a minute' },
  { title: 'Price confirmed', note: 'Before we set off' },
  { title: 'Fitter sent', note: `Within ${site.fitterEtaMin} minutes` },
  { title: 'Fitted on the spot', note: 'Back on the road' },
];

// Area hubs. Pages are built by Lane E under /mobile-tyre-fitting/[slug]; M25 under /emergency-tyre/m25.
export const AREA_CHIPS: ReadonlyArray<{ label: string; href: string }> = [
  { label: 'North London', href: '/mobile-tyre-fitting/north-london' },
  { label: 'South London', href: '/mobile-tyre-fitting/south-london' },
  { label: 'East London', href: '/mobile-tyre-fitting/east-london' },
  { label: 'West London', href: '/mobile-tyre-fitting/west-london' },
  { label: 'Central', href: '/mobile-tyre-fitting/central-london' },
  { label: 'M25', href: '/emergency-tyre/m25' },
  { label: 'A406 North Circular', href: '/mobile-tyre-fitting/a406-north-circular' },
];
