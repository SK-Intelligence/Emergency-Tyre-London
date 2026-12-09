import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AnswerBlock } from '@/components/content/AnswerBlock';
import { ContentPage } from '@/components/content/ContentPage';
import { FaqList } from '@/components/content/FaqList';
import { ProseSection } from '@/components/content/ProseSection';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { SafetyTip } from '@/components/content/SafetyTip';
import { ServiceHero } from '@/components/content/heroes/ServiceHeroes';
import { anchorId } from '@/components/content/heroes/parts';
import { getArea } from '@/content/areas';
import { m25Policy, m25Ranges } from '@/content/m25';
import { getService, services } from '@/content/services';
import { areaPath, m25IndexMeta, m25Path, pageMeta, servicePath, servicesIndexMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

export const dynamicParams = false;

export const generateStaticParams = () => services.map((s) => ({ slug: s.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!getService(slug)) return {};
  const { title, description, path } = pageMeta(servicePath(slug));
  return buildMetadata({ title, description, path });
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();

  const path = servicePath(service.slug);
  const isMotorway = service.slug === 'motorway-m25-callout';
  const areaLinks = service.relatedAreaSlugs.flatMap((s) => {
    const a = getArea(s);
    return a ? [{ label: `Mobile tyre fitting in ${a.name}`, href: areaPath(a.slug) }] : [];
  });
  const otherServices = services
    .filter((s) => s.slug !== service.slug)
    .map((s) => ({ label: s.h1, href: servicePath(s.slug) }));

  return (
    <ContentPage
      path={path}
      crumbs={[
        { name: 'Services', path: servicesIndexMeta.path },
        { name: service.h1, path },
      ]}
      h1={service.h1}
      intro={service.intro}
      faqs={service.faqs}
      hero={(base) => <ServiceHero base={base} service={service} />}
      lead={service.answer ? <AnswerBlock answer={service.answer} /> : null}
    >
      {isMotorway ? <SafetyTip title="How we help on the M25">{m25Policy}</SafetyTip> : null}
      {service.sections.map((s) => (
        <ProseSection key={s.heading} id={anchorId(s.heading)} heading={s.heading} body={s.body} />
      ))}
      {isMotorway ? (
        <RelatedLinks
          heading="M25 emergency tyre help by junction"
          links={[
            ...m25Ranges.map((r) => ({ label: `${r.name}: emergency tyre help`, href: m25Path(r.slug) })),
            { label: 'Flat tyre on the M25: what to do and which junction range to choose', href: m25IndexMeta.path },
          ]}
        />
      ) : null}
      <FaqList faqs={service.faqs} heading={`${service.h1}: questions`} />
      <RelatedLinks heading="Where we do this" links={areaLinks} />
      <RelatedLinks
        heading="More help"
        links={[
          ...otherServices,
          { label: 'Emergency tyre fitting prices', href: '/prices' },
          { label: 'Tyre failure safety guide', href: '/safety' },
        ]}
      />
    </ContentPage>
  );
}
