import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContentPage } from '@/components/content/ContentPage';
import { EtaNote } from '@/components/content/EtaNote';
import { FactList } from '@/components/content/FactList';
import { FaqList } from '@/components/content/FaqList';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { SafetyTip } from '@/components/content/SafetyTip';
import { AreaHero } from '@/components/content/heroes/AreaHeroes';
import { areas, getArea } from '@/content/areas';
import { getM25Range } from '@/content/m25';
import { getService } from '@/content/services';
import { areaPath, areasIndexMeta, m25IndexMeta, m25Path, pageMeta, servicePath } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

// Hourly ISR so the Google rating/reviews (lib/google-reviews.ts) refresh at runtime, where the real
// GOOGLE_PLACES_API_KEY is available (CI's prebuilt build only sees Vercel's sensitive-value placeholder).
// The Places fetch itself stays cached for 24h, so this is still about one Places call a day.
export const revalidate = 3600;


export const dynamicParams = false;

export const generateStaticParams = () => areas.map((a) => ({ slug: a.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!getArea(slug)) return {};
  const { title, description, path } = pageMeta(areaPath(slug));
  return buildMetadata({ title, description, path });
}

export default async function AreaPage({ params }: Props) {
  const { slug } = await params;
  const area = getArea(slug);
  if (!area) notFound();

  const path = areaPath(area.slug);
  const hub = area.hubSlug ? getArea(area.hubSlug) : undefined;
  const crumbs = [
    { name: 'Areas', path: areasIndexMeta.path },
    ...(hub ? [{ name: area.outsideLondon ? `${hub.name} & nearby` : hub.name, path: areaPath(hub.slug) }] : []),
    { name: area.name, path },
  ];

  const spokes = areas.filter((a) => a.hubSlug === area.slug);
  const neighbours = area.neighbourSlugs.flatMap((s) => {
    const n = getArea(s);
    return n ? [{ label: `Mobile tyre fitting in ${n.name}`, href: areaPath(n.slug) }] : [];
  });
  const m25Links = (area.m25RangeSlugs ?? []).flatMap((s) => {
    const r = getM25Range(s);
    return r ? [{ label: `${r.name}: emergency tyre help`, href: m25Path(r.slug) }] : [];
  });
  const serviceLinks = area.serviceSlugs.flatMap((s) => {
    const sv = getService(s);
    return sv ? [{ label: sv.h1, href: servicePath(sv.slug) }] : [];
  });

  return (
    <ContentPage path={path} crumbs={crumbs} h1={area.h1} intro={area.intro} faqs={area.faqs} hero={(base) => <AreaHero base={base} area={area} />}>
      <EtaNote>{area.etaText}</EtaNote>
      <FactList heading={`Roads and junctions we cover in ${area.name}`} items={area.roads} />
      <FactList heading={`Landmarks near you in ${area.name}`} items={area.landmarks} />
      <SafetyTip>{area.safetyTip}</SafetyTip>
      <FaqList faqs={area.faqs} heading={`${area.name} tyre fitting questions`} />
      {spokes.length > 0 ? (
        <RelatedLinks
          heading={`Boroughs and routes in ${area.name}`}
          links={spokes.map((s) => ({ label: `Mobile tyre fitting in ${s.name}`, href: areaPath(s.slug) }))}
        />
      ) : null}
      {hub ? (
        <RelatedLinks
          heading={area.outsideLondon ? 'Nearby areas' : 'Part of a wider area'}
          links={[{ label: `Mobile tyre fitting across ${hub.name}`, href: areaPath(hub.slug) }]}
        />
      ) : null}
      <RelatedLinks heading="Nearby areas" links={neighbours} />
      {area.county && m25Links.length === 0 ? null : (
        <RelatedLinks
          heading="Motorway and ring road"
          links={[...m25Links, { label: 'All M25 emergency tyre help by junction', href: m25IndexMeta.path }]}
        />
      )}
      <RelatedLinks heading="Services we bring to your car" links={serviceLinks} />
    </ContentPage>
  );
}
