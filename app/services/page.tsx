import { hubSections } from '@/content/pages';
import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { ProseSection } from '@/components/content/ProseSection';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { services } from '@/content/services';
import { areasIndexMeta, m25IndexMeta, servicePath, servicesIndexMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata(servicesIndexMeta);

export default function ServicesIndex() {
  return (
    <ContentPage
      path={servicesIndexMeta.path}
      crumbs={[{ name: 'Services', path: servicesIndexMeta.path }]}
      h1={servicesIndexMeta.h1}
      intro="Every job is done at your car by a mobile fitter, day or night. You get a fixed price on the phone before anyone sets off."
    >
      <ProseSection heading="What we do">
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
          {services.map((s) => (
            <li key={s.slug} className="rounded-xl bg-surface p-4">
              <a href={servicePath(s.slug)} className="text-[1.125rem] font-extrabold text-ink underline underline-offset-4">
                {s.h1}
              </a>
            </li>
          ))}
        </ul>
      </ProseSection>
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
