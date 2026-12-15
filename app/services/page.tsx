import { hubSections } from '@/content/pages';
import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { ProseSection } from '@/components/content/ProseSection';
import { ServicesIndexHero } from '@/components/content/heroes/ServiceHeroes';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { services } from '@/content/services';
import { areasIndexMeta, m25IndexMeta, servicesIndexMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

// Hourly ISR so the Google rating/reviews (lib/google-reviews.ts) refresh at runtime, where the real
// GOOGLE_PLACES_API_KEY is available (CI's prebuilt build only sees Vercel's sensitive-value placeholder).
// The Places fetch itself stays cached for 24h, so this is still about one Places call a day.
export const revalidate = 3600;


export const metadata: Metadata = buildMetadata(servicesIndexMeta);

export default function ServicesIndex() {
  return (
    <ContentPage
      path={servicesIndexMeta.path}
      crumbs={[{ name: 'Services', path: servicesIndexMeta.path }]}
      h1={servicesIndexMeta.h1}
      intro="Every job is done at your car by a mobile fitter, day or night. You get a fixed price on the phone before anyone sets off."
      hero={(base) => <ServicesIndexHero base={base} services={services} />}
    >
      {hubSections.services.map((section) => <ProseSection key={section.heading} heading={section.heading} body={section.body} />)}
      <RelatedLinks
        heading="Where we work"
        links={[
          { label: 'Mobile tyre fitting areas across London', href: areasIndexMeta.path },
          { label: 'M25 emergency tyre help by junction', href: m25IndexMeta.path },
          { label: 'Emergency tyre fitting prices', href: '/prices' },
        ]}
      />
    </ContentPage>
  );
}
