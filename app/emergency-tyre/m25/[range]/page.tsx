import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContentPage } from '@/components/content/ContentPage';
import { EtaNote } from '@/components/content/EtaNote';
import { FactList } from '@/components/content/FactList';
import { FaqList } from '@/components/content/FaqList';
import { ProseSection } from '@/components/content/ProseSection';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { SafetyTip } from '@/components/content/SafetyTip';
import { getArea } from '@/content/areas';
import { getM25Range, m25Policy, m25Ranges } from '@/content/m25';
import { areaPath, m25IndexMeta, m25Path, pageMeta, servicePath } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

export const dynamicParams = false;

export const generateStaticParams = () => m25Ranges.map((r) => ({ range: r.slug }));

type Props = { params: Promise<{ range: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { range } = await params;
  if (!getM25Range(range)) return {};
  const { title, description, path } = pageMeta(m25Path(range));
  return buildMetadata({ title, description, path });
}

export default async function M25RangePage({ params }: Props) {
  const { range } = await params;
  const entry = getM25Range(range);
  if (!entry) notFound();

  const path = m25Path(entry.slug);
  const nearby = entry.nearbyAreaSlugs.flatMap((s) => {
    const a = getArea(s);
    return a ? [{ label: `Mobile tyre fitting in ${a.name}`, href: areaPath(a.slug) }] : [];
  });
  const others = m25Ranges
    .filter((r) => r.slug !== entry.slug)
    .map((r) => ({ label: `${r.name}: emergency tyre help`, href: m25Path(r.slug) }));

  return (
    <ContentPage
      path={path}
      crumbs={[
        { name: 'M25', path: m25IndexMeta.path },
        { name: entry.name, path },
      ]}
      h1={entry.h1}
      intro={entry.intro}
      faqs={entry.faqs}
    >
      <SafetyTip title="How we help on the M25">{m25Policy}</SafetyTip>
      <EtaNote>{entry.etaText}</EtaNote>
      <ProseSection heading={`Junctions in ${entry.name}`}>
        <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
          {entry.junctions.map((j) => (
            <li key={j.number} className="rounded-xl bg-surface px-4 py-3 text-[0.9375rem]">
              <strong>Junction {j.number}</strong>: {j.name}
            </li>
          ))}
        </ul>
      </ProseSection>
      <FactList heading="Roads on this stretch" items={entry.roads} />
      <SafetyTip>{entry.safetyTip}</SafetyTip>
      <FaqList faqs={entry.faqs} heading={`${entry.name} tyre questions`} />
      <RelatedLinks heading="Nearby London areas" links={nearby} />
      <RelatedLinks heading="Other M25 stretches" links={others} />
      <RelatedLinks
        heading="Related help"
        links={[
          { label: 'Motorway and M25 tyre call-out service', href: servicePath('motorway-m25-callout') },
          { label: 'Tyre failure safety guide', href: '/safety' },
          { label: 'Emergency tyre fitting prices', href: '/prices' },
        ]}
      />
    </ContentPage>
  );
}
