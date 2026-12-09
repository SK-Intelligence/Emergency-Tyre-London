import type { Metadata } from 'next';
import { AnswerBlock } from '@/components/content/AnswerBlock';
import { ContentPage } from '@/components/content/ContentPage';
import { FaqList } from '@/components/content/FaqList';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { FaqHero } from '@/components/content/heroes/CompanyHeroes';
import { anchorId } from '@/components/content/heroes/parts';
import { faqPage } from '@/content/pages';
import { areasIndexMeta, m25IndexMeta, pageMeta, servicesIndexMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

const path = '/faq';

export const metadata: Metadata = buildMetadata(pageMeta(path));

export default function FaqPage() {
  const p = faqPage;
  const all = p.groups.flatMap((g) => g.faqs);
  return (
    <ContentPage path={path} crumbs={[{ name: 'FAQ', path }]} h1={p.h1} intro={p.intro} faqs={all}
      hero={(base) => <FaqHero base={base} groups={p.groups.map((g) => ({ heading: g.heading, count: g.faqs.length }))} />}
      lead={p.answer ? <AnswerBlock answer={p.answer} /> : null}
    >
      {p.groups.map((g) => (
        <FaqList key={g.heading} id={anchorId(g.heading)} faqs={g.faqs} heading={g.heading} />
      ))}
      <RelatedLinks
        heading="More help"
        links={[
          { label: 'Tyre failure safety guide', href: '/safety' },
          { label: 'Emergency tyre fitting prices', href: '/prices' },
          { label: 'Emergency tyre services we offer', href: servicesIndexMeta.path },
          { label: 'Mobile tyre fitting areas across London', href: areasIndexMeta.path },
          { label: 'M25 emergency tyre help by junction', href: m25IndexMeta.path },
        ]}
      />
    </ContentPage>
  );
}
