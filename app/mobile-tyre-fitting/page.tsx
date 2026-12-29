import { ProseSection } from '@/components/content/ProseSection';
import { beyondLondonAreas, beyondLondonSection, hubSections } from '@/content/pages';
import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { AreasIndexHero } from '@/components/content/heroes/AreaHeroes';
import { areas, farTowns } from '@/content/areas';
import { areaPath, areasIndexMeta, m25IndexMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

// Hourly ISR so the Google rating/reviews (lib/google-reviews.ts) refresh at runtime, where the real
// GOOGLE_PLACES_API_KEY is available (CI's prebuilt build only sees Vercel's sensitive-value placeholder).
// The Places fetch itself stays cached for 24h, so this is still about one Places call a day.
export const revalidate = 3600;


export const metadata: Metadata = buildMetadata(areasIndexMeta);

export default function AreasIndex() {
  const hubs = areas.filter((a) => a.kind === 'hub');
  const rest = areas.filter((a) => a.kind !== 'hub' && !a.county);
  return (
    <ContentPage
      path={areasIndexMeta.path}
      crumbs={[{ name: 'Areas', path: areasIndexMeta.path }]}
      h1={areasIndexMeta.h1}
      intro="We come to your vehicle across Greater London and nearby towns, including on the M25 and M4. We can fit on a suitable hard shoulder when it is safe and lawful. Choose the area where your vehicle has stopped or call with your exact location."
      hero={(base) => <AreasIndexHero base={base} hubs={hubs} />}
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
        heading="Towns further from London, up to the Midlands"
        links={farTowns.map((a) => ({ label: `Mobile tyre fitting in ${a.name}`, href: areaPath(a.slug) }))}
      />
      <RelatedLinks
        heading="Motorway"
        links={[{ label: 'M25 emergency tyre help by junction', href: m25IndexMeta.path }]}
      />
      {hubSections.areas.map((section) => <ProseSection key={section.heading} heading={section.heading} body={section.body} />)}
      {beyondLondonAreas.length > 0 ? (
        <ProseSection heading={beyondLondonSection.heading} body={beyondLondonSection.lead}>
          <ul className="m-0 mt-3 grid list-none grid-cols-2 gap-2 p-0 md:grid-cols-3 lg:grid-cols-4">
            {beyondLondonAreas.map((a) => (
              <li key={a.name} className="rounded-xl bg-surface px-3 py-2">
                <span className="block text-[0.9375rem] font-extrabold leading-snug text-ink">{a.name}</span>
                {a.towns.length ? <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted">{a.towns.join(', ')}</span> : null}
              </li>
            ))}
          </ul>
        </ProseSection>
      ) : (
        <ProseSection body={beyondLondonSection.notListed} />
      )}
    </ContentPage>
  );
}
