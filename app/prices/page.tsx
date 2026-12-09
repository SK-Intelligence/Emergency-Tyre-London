import type { Metadata } from 'next';
import { AnswerBlock } from '@/components/content/AnswerBlock';
import { ContentPage } from '@/components/content/ContentPage';
import { FaqList } from '@/components/content/FaqList';
import { ProseSection } from '@/components/content/ProseSection';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { PricesHero } from '@/components/content/heroes/CompanyHeroes';
import { pricesPage } from '@/content/pages';
import { areasIndexMeta, pageMeta, servicesIndexMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

const path = '/prices';

export const metadata: Metadata = buildMetadata(pageMeta(path));

export default function PricesPage() {
  const p = pricesPage;
  return (
    <ContentPage
      path={path}
      crumbs={[{ name: 'Prices', path }]}
      h1={p.h1}
      intro={p.intro}
      faqs={p.faqs}
      hero={(base) => <PricesHero base={base} included={p.included} pricesAnchor="guide-prices" />}
      lead={p.answer ? <AnswerBlock answer={p.answer} /> : null}
    >
      <ProseSection id="guide-prices" heading="How we price a job">
        <ul className="m-0 list-none divide-y divide-line p-0">
          {p.rows.map((r) => (
            <li key={r.item} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
              <div>
                <p className="m-0 font-extrabold">{r.item}</p>
                {r.note ? <p className="m-0 text-[0.9375rem] text-muted">{r.note}</p> : null}
              </div>
              <p className="m-0 shrink-0 font-extrabold">
                {r.ownerConfirmed ? <>From {r.from}</> : 'Price confirmed on the phone'}
              </p>
            </li>
          ))}
        </ul>
      </ProseSection>
      <ProseSection heading="What is included">
        <ul className="m-0 list-disc pl-5 text-[1.0625rem]">
          {p.included.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
        <p className="mb-0 mt-3 max-w-[65ch] text-[1.0625rem]">{p.noSurprises}</p>
      </ProseSection>
      <FaqList faqs={p.faqs} heading="Price questions" />
      <RelatedLinks
        heading="Related pages"
        links={[
          { label: 'Emergency tyre services we offer', href: servicesIndexMeta.path },
          { label: 'Mobile tyre fitting areas across London', href: areasIndexMeta.path },
        ]}
      />
    </ContentPage>
  );
}
