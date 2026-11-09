// Homepage copy that is not business fact. Lane D supplies final FAQ copy later: replace HOME_FAQS in place.
import type { Faq } from '@/content/types';
import { site } from '@/lib/config';

export const HOME_FAQS: ReadonlyArray<Faq> = [
  {
    q: 'How fast can you get to me?',
    a: `We aim to have a fitter with you within about ${site.fitterEtaMin} minutes of dispatch. Travel time depends on traffic and where you are, and the dispatcher will give you a live estimate when they ring.`,
  },
  {
    q: 'Do I need to know my tyre size?',
    a: 'No. The size is printed on the side of the tyre, but if you cannot read it just tell the dispatcher your car registration and they will find it.',
  },
  {
    q: 'What does it cost?',
    a: 'The price depends on the tyre size and brand. The dispatcher confirms the full price with you before anyone sets off, so there are no surprises at the roadside.',
  },
  {
    q: 'Can you remove a locking wheel nut?',
    a: 'Often yes. If you have lost the key, tell the dispatcher when you call so the fitter brings the right tools.',
  },
];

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
