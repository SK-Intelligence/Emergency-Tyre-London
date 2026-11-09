import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { ProseSection } from '@/components/content/ProseSection';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { SafetyTip } from '@/components/content/SafetyTip';
import { m25Policy, m25Ranges } from '@/content/m25';
import { m25IndexMeta, m25Path, servicePath } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata(m25IndexMeta);

export default function M25Index() {
  return (
    <ContentPage
      path={m25IndexMeta.path}
      crumbs={[{ name: 'M25', path: m25IndexMeta.path }]}
      h1={m25IndexMeta.h1}
      intro="The M25 is 117 miles of fast, busy road, so a tyre failure needs a calm plan. Find the junction range you are in for local advice, then get somewhere safe and call us."
    >
      <SafetyTip title="How we help on the M25">{m25Policy}</SafetyTip>
      <ProseSection heading="Choose your M25 junction range">
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
          {m25Ranges.map((r) => (
            <li key={r.slug} className="rounded-xl bg-surface p-4">
              <a href={m25Path(r.slug)} className="text-[1.125rem] font-extrabold text-ink underline underline-offset-4">
                {r.name}: emergency tyre help
              </a>
              <p className="mb-0 mt-1 text-[0.9375rem] text-muted">{r.junctions.length} junctions covered</p>
            </li>
          ))}
        </ul>
      </ProseSection>
      <RelatedLinks
        heading="More motorway help"
        links={[
          { label: 'Motorway and M25 tyre call-out service', href: servicePath('motorway-m25-callout') },
          { label: 'Tyre failure safety guide', href: '/safety' },
        ]}
      />
    </ContentPage>
  );
}
