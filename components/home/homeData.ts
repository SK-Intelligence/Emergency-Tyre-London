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

