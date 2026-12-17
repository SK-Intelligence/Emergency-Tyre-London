import type { Metadata } from 'next';
import { AnswerBlock } from '@/components/content/AnswerBlock';
import { ContentPage } from '@/components/content/ContentPage';
import { FaqList } from '@/components/content/FaqList';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { GuideHero } from '@/components/content/heroes/GuideHero';
import { anchorId } from '@/components/content/heroes/parts';
import { TyreSizeHelp } from '@/components/tyre-size/TyreSizeHelp';
import { guide, type GuideSection } from '@/content/guide';
import { findSizeMeta, guideMeta, pageMeta, servicePath } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

const path = guideMeta.path;

export const metadata: Metadata = buildMetadata(pageMeta(path));

const heading = (start: string) => guide.sections.find((s) => s.heading.startsWith(start))?.heading ?? guide.sections[0].heading;

const host = (url: string) => new URL(url).hostname.replace(/^www\./, '');

function GuideTableView({ table }: { table: NonNullable<GuideSection['table']> }) {
  return (
    <div className="mt-3 overflow-x-auto rounded-xl border border-line md:max-w-md">
      <table className="w-full border-collapse text-left text-[0.9375rem] [font-variant-numeric:tabular-nums]">
        <caption className="px-4 pb-1 pt-3 text-left text-[0.8125rem] font-bold text-muted">{table.caption}</caption>
        <thead>
          <tr className="border-b border-line">
            {table.columns.map((c) => (
              <th key={c} scope="col" className="px-4 py-2 font-extrabold">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map(([a, b]) => (
            <tr key={a} className="border-b border-line last:border-b-0 even:bg-surface">
              <th scope="row" className="px-4 py-2 font-extrabold">
                {a}
              </th>
              <td className="px-4 py-2">{b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GuideSectionView({ section }: { section: GuideSection }) {
  return (
    <section id={anchorId(section.heading)} className="prose-section scroll-mt-28">
      <h2 className="m-0 mb-3 text-[1.5rem] md:text-3xl">{section.heading}</h2>
      <div className="rounded-xl bg-surface px-4 py-4 md:max-w-[70ch] md:p-6">
        <p className="m-0 max-w-[65ch] text-[1.0625rem] leading-relaxed">{section.body}</p>
      </div>
      {section.table ? <GuideTableView table={section.table} /> : null}
      <p className="m-0 mt-2 text-[0.8125rem] font-bold uppercase tracking-[0.08em] text-muted">
        {section.sources.length > 1 ? 'Sources' : 'Source'}
      </p>
      <ul className="m-0 list-none p-0">
        {section.sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} rel="noopener" className="inline-flex min-h-11 items-center gap-2 text-[0.9375rem] text-ink underline decoration-line underline-offset-4">
              {s.label}
              <span className="text-[0.8125rem] text-muted no-underline">{host(s.url)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function TyreSizeGuidePage() {
  return (
    <ContentPage
      path={path}
      crumbs={[{ name: 'Tyre size guide', path }]}
      h1={guideMeta.h1}
      intro={guide.intro}
      faqs={guide.faqs}
      lead={
        <>
          <div className="rounded-xl border-2 border-ink px-4 py-1">
            <TyreSizeHelp summary="Can't find the size on your tyre? 3 quick ways" summaryClassName="text-ink" />
            <a href={findSizeMeta.path} className="mb-2 inline-flex min-h-11 items-center gap-1 text-[0.9375rem] font-bold text-ink underline underline-offset-4">
              Open the tyre-size finder <span aria-hidden="true">›</span>
            </a>
          </div>
          <AnswerBlock answer={guide.answer} />
        </>
      }
      cta={{ heading: 'Know your size? Call us', pill: false }}
      hero={(base) => (
        <GuideHero base={base} sectionHeadings={{ size: heading('Width'), load: heading('Load index'), speed: heading('Speed rating') }} />
      )}
    >
      {guide.sections.map((s) => (
        <GuideSectionView key={s.heading} section={s} />
      ))}
      <FaqList faqs={guide.faqs} heading="Tyre size questions" />
      <RelatedLinks
        heading="Related services"
        links={[
          { label: 'Run-flat tyre replacement', href: servicePath('run-flat-tyres') },
          { label: 'Van tyre fitting (up to 3.5 t)', href: servicePath('van-tyres') },
          { label: 'Mobile puncture repair', href: servicePath('puncture-repair') },
        ]}
      />
    </ContentPage>
  );
}
