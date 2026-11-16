import { ProseSection } from '@/components/content/ProseSection';
import { hubSections } from '@/content/pages';
import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { areas } from '@/content/areas';
import { areaPath, areasIndexMeta, m25IndexMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata(areasIndexMeta);

export default function AreasIndex() {
  const hubs = areas.filter((a) => a.kind === 'hub');
  const rest = areas.filter((a) => a.kind !== 'hub');
  return (
    <ContentPage
      path={areasIndexMeta.path}
      crumbs={[{ name: 'Areas', path: areasIndexMeta.path }]}
      h1={areasIndexMeta.h1}
      intro="A mobile fitter can reach you anywhere in Greater London, on the M25, and in Slough and Spelthorne just beyond it. Choose your area for local roads, realistic arrival times and safety advice, or call straight away."
    >
      <RelatedLinks
        heading="London areas"
        links={hubs.map((a) => ({ label: `Mobile tyre fitting in ${a.name}`, href: areaPath(a.slug) }))}
      />
      <RelatedLinks
        heading="Boroughs and ring roads"
        links={rest.map((a) => ({ label: `Mobile tyre fitting in ${a.name}`, href: areaPath(a.slug) }))}
      />
      <RelatedLinks
        heading="Motorway"
        links={[{ label: 'M25 emergency tyre help by junction', href: m25IndexMeta.path }]}
      />
      {hubSections.areas.map((section) => <ProseSection key={section.heading} heading={section.heading} body={section.body} />)}
    </ContentPage>
  );
}
