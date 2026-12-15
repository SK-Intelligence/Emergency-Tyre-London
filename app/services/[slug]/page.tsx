import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AnswerBlock } from '@/components/content/AnswerBlock';
import { ContentPage } from '@/components/content/ContentPage';
import { FaqList } from '@/components/content/FaqList';
import { ProseSection } from '@/components/content/ProseSection';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { SafetyTip } from '@/components/content/SafetyTip';
import { SourceList } from '@/components/content/SourceList';
import { ServiceHero } from '@/components/content/heroes/ServiceHeroes';
import { anchorId } from '@/components/content/heroes/parts';
import { getArea } from '@/content/areas';
import { m25Policy, m25Ranges } from '@/content/m25';
import { EMERGENCY_SERVICE_SLUG, emergencyLinkLabel, getService, services } from '@/content/services';
import { areaPath, m25IndexMeta, m25Path, pageMeta, servicePath, servicesIndexMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

// Hourly ISR so the Google rating/reviews (lib/google-reviews.ts) refresh at runtime, where the real
// GOOGLE_PLACES_API_KEY is available (CI's prebuilt build only sees Vercel's sensitive-value placeholder).
// The Places fetch itself stays cached for 24h, so this is still about one Places call a day.
export const revalidate = 3600;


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
  const offering = service.offeringOnly;
  // Offering-only pages (van, booked, HGV) link to the emergency service under a label with no 24/7 or timing
  // claim, so nothing on the page implies that cover applies to them.
  const otherServices = services
    .filter((s) => s.slug !== service.slug)
    .map((s) => ({
      label: offering && s.slug === EMERGENCY_SERVICE_SLUG ? emergencyLinkLabel : s.h1,
      href: servicePath(s.slug),
    }));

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
      cta={offering ? { heading: offering.ctaHeading, pill: offering.fromPrice } : undefined}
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
      {service.sources?.length ? <SourceList sources={service.sources} /> : null}
      <FaqList faqs={service.faqs} heading={`${service.h1}: questions`} />
      <RelatedLinks heading="Where we do this" links={areaLinks} />
      <RelatedLinks
        heading="More help"
        links={[
          ...otherServices,
          ...(offering?.fromPrice === false ? [] : [{ label: 'Emergency tyre fitting prices', href: '/prices' }]),
          { label: 'Tyre failure safety guide', href: '/safety' },
        ]}
      />
    </ContentPage>
  );
}
