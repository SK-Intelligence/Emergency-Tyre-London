import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContentPage } from '@/components/content/ContentPage';
import { EtaNote } from '@/components/content/EtaNote';
import { M25Sources } from '@/components/content/M25Sources';
import { FaqList } from '@/components/content/FaqList';
import { ProseSection } from '@/components/content/ProseSection';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { SafetyTip } from '@/components/content/SafetyTip';
import { MotorwayHero } from '@/components/content/heroes/SafetyHeroes';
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
      hero={(base) => <MotorwayHero base={base} range={entry} stepsHref="/safety" />}
    >
      <SafetyTip title="How we help on the M25">{m25Policy}</SafetyTip>
      <EtaNote>{entry.etaText}</EtaNote>
      <ProseSection heading={`Junctions in ${entry.name}`}>
        <table className="w-full border-collapse text-left text-[0.9375rem]">
          <caption className="sr-only">Junction numbers and connecting roads for {entry.name}</caption>
          <thead>
            <tr className="border-b-2 border-line">
              <th scope="col" className="py-3 pr-3">Junction</th>
              <th scope="col" className="py-3">Connecting roads and places</th>
            </tr>
          </thead>
          <tbody>
            {entry.junctions.map((j) => (
              <tr key={j.number} className="border-b border-line align-top">
                <th scope="row" className="py-3 pr-3 font-bold">J{j.number}</th>
                <td className="py-3">{j.name}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ProseSection>
      <ProseSection heading="Meeting points and access">
        <p className="mt-0 max-w-[65ch] leading-relaxed">These places help you describe your location if you are already there. Once safe, tell us where your vehicle is stopped so we can assess fitting there, including on a suitable hard shoulder.</p>
        {entry.meetingPoints.map((point) => (
          <div key={point.name} className="mb-5 rounded-xl bg-surface p-4">
            <h3 className="m-0 mb-2 text-xl font-bold">{point.name}</h3>
            <p className="m-0 mb-2 max-w-[65ch] leading-relaxed">{point.location}</p>
            <p className="m-0 max-w-[65ch] leading-relaxed">{point.access}</p>
            <M25Sources refs={point.sourceRefs} />
          </div>
        ))}
      </ProseSection>
      <ProseSection heading="Smart motorway sections and hard shoulders">
        {entry.smartSections.map((section) => (
          <div key={section.heading} className="mb-5">
            <h3 className="m-0 mb-2 text-xl font-bold">{section.heading}</h3>
            <p className="m-0 max-w-[65ch] leading-relaxed">{section.body}</p>
            <M25Sources refs={section.sourceRefs} />
          </div>
        ))}
      </ProseSection>
      <ProseSection heading="Approach roads">
        <h3 className="m-0 mb-2 text-xl font-bold">{entry.approachRoads.heading}</h3>
        <p className="m-0 max-w-[65ch] leading-relaxed">{entry.approachRoads.body}</p>
        <M25Sources refs={entry.approachRoads.sourceRefs} />
      </ProseSection>
      <SafetyTip>{entry.safetyTip}</SafetyTip>
      <FaqList faqs={entry.faqs} heading={`${entry.name} tyre questions`} />
      <ProseSection heading="Sources for this stretch">
        <M25Sources refs={entry.sourceRefs} />
      </ProseSection>
      <RelatedLinks heading="Nearby areas" links={nearby} />
      <RelatedLinks heading="Other M25 stretches" links={others} />
      <RelatedLinks
        heading="Related help"
        links={[
          { label: 'Motorway and M25 tyre call-out service', href: servicePath('motorway-m25-callout') },
          ...(entry.slug === 'j11-j15'
            ? [{ label: 'M4 emergency tyre fitting near Heathrow and Slough', href: servicePath('m4-emergency-tyre-fitting') }]
            : []),
          { label: 'Tyre failure safety guide', href: '/safety' },
          { label: 'Emergency tyre fitting prices', href: '/prices' },
        ]}
      />
    </ContentPage>
  );
}
