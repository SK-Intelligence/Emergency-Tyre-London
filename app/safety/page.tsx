import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { m25Policy } from '@/content/m25';
import { safetyPage } from '@/content/pages';
import { SafetyTip } from '@/components/content/SafetyTip';
import { SafetyHero } from '@/components/content/heroes/SafetyHeroes';
import { anchorId } from '@/components/content/heroes/parts';
import { m25IndexMeta, pageMeta, servicePath } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

const path = '/safety';

export const metadata: Metadata = buildMetadata(pageMeta(path));

export default function SafetyPage() {
  const p = safetyPage;
  return (
    <ContentPage path={path} crumbs={[{ name: 'Safety', path }]} h1={p.h1} intro={p.intro} hero={(base) => <SafetyHero base={base} />}>
      {p.sections.map((s) => (
        <section key={s.heading} id={anchorId(s.heading)} className="scroll-mt-28">
          <h2 className="m-0 mb-3 text-[1.5rem] md:text-3xl">{s.heading}</h2>
          <ul className="m-0 list-disc pl-5 text-[1.0625rem] leading-relaxed">
            {s.points.map((pt) => (
              <li key={pt} className="mb-1 max-w-[65ch]">{pt}</li>
            ))}
          </ul>
        </section>
      ))}
      <SafetyTip title="How we help on the M25">{m25Policy}</SafetyTip>
      <section>
        <h2 className="m-0 mb-3 text-[1.5rem] md:text-3xl">Sources</h2>
        <ul className="m-0 list-disc pl-5">
          {p.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} rel="noopener noreferrer" className="underline underline-offset-4">{s.label}</a>
            </li>
          ))}
        </ul>
      </section>
      <RelatedLinks
        heading="Motorway help"
        links={[
          { label: 'Motorway and M25 tyre call-out service', href: servicePath('motorway-m25-callout') },
          { label: 'Flat tyre on the M25: safety steps, emergency areas and junction picker', href: m25IndexMeta.path },
          { label: 'Emergency tyre fitting questions answered', href: '/faq' },
        ]}
      />
    </ContentPage>
  );
}
