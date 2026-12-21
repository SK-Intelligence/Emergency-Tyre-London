import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { M25Sources } from '@/components/content/M25Sources';
import { ProseSection } from '@/components/content/ProseSection';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { SafetyTip } from '@/components/content/SafetyTip';
import { MotorwayHero } from '@/components/content/heroes/SafetyHeroes';
import { m25Guide, m25Policy, m25Ranges } from '@/content/m25';
import { m25IndexMeta, m25Path, servicePath } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata(m25IndexMeta);

export default function M25Index() {
  return (
    <ContentPage
      path={m25IndexMeta.path}
      crumbs={[{ name: 'M25', path: m25IndexMeta.path }]}
      h1={m25IndexMeta.h1}
      intro={m25Guide.intro}
      hero={(base) => <MotorwayHero base={base} stepsHref="#m25-first-steps" />}
    >
      <SafetyTip title="How we help on the M25">{m25Policy}</SafetyTip>
      <ProseSection id="m25-first-steps" heading="Flat tyre on the M25: what to do first">
        <ol className="m-0 list-decimal space-y-3 pl-6 text-[1.0625rem] leading-relaxed">
          {m25Guide.steps.map((step) => <li key={step} className="max-w-[65ch]">{step}</li>)}
        </ol>
      </ProseSection>
      <ProseSection heading="Emergency areas and the SOS telephone" body={m25Guide.emergencyAreas} />
      <ProseSection heading="Red X signs and changing motorway layouts" body={m25Guide.redX} />
      <ProseSection heading="Choose your M25 junction range">
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
          {m25Ranges.map((r) => (
            <li key={r.slug} className="rounded-xl bg-surface p-4">
              <a href={m25Path(r.slug)} className="text-[1.125rem] font-extrabold text-ink underline underline-offset-4">
                {r.name}: {r.routeLabel}
              </a>
              <p className="mb-0 mt-1 text-[0.9375rem] text-muted">J{r.junctions[0].number}–J{r.junctions.at(-1)?.number}: meeting points and road layout</p>
            </li>
          ))}
        </ul>
      </ProseSection>
      <ProseSection heading="Describe where you are safely stopped" body={m25Guide.location} />
      <ProseSection heading="Official guidance and motorway layout sources">
        <M25Sources refs={m25Guide.sourceRefs} />
      </ProseSection>
      <RelatedLinks
        heading="More motorway help"
        links={[
          { label: 'Motorway and M25 tyre call-out service', href: servicePath('motorway-m25-callout') },
          { label: 'M4 emergency tyre fitting near Heathrow and Slough', href: servicePath('m4-emergency-tyre-fitting') },
          { label: 'Tyre failure safety guide', href: '/safety' },
        ]}
      />
    </ContentPage>
  );
}
