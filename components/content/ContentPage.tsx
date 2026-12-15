import { AnswerBlock } from '@/components/content/AnswerBlock';
import { Breadcrumbs } from '@/components/content/Breadcrumbs';
import { PageBody } from '@/components/content/PageBody';
import { PageCta } from '@/components/content/PageCta';
import { UpdatedOn } from '@/components/content/UpdatedOn';
import { JsonLd } from '@/components/seo/JsonLd';
import { pageAnswers } from '@/content/answers';
import type { Faq } from '@/content/types';
import { breadcrumbJsonLd, faqJsonLd, pageJsonLd } from '@/lib/jsonld';
import type { HeroBase } from './heroes/parts';
import { linkPhones } from './linkPhones';
import { splitIntro } from './splitIntro';

type Crumb = { name: string; path: string };

/**
 * Shared page frame: breadcrumbs (UI + JSON-LD), FAQPage JSON-LD built from the same `faqs`
 * array the page renders, then the page type's own dark hero (components/content/heroes: service, area,
 * M25, prices, about, contact, FAQ, safety each lay out their first screen differently) with Call now +
 * callback near the top, the rest of the intro as the opening card of the body, CTA after the content.
 */
export function ContentPage({
  path,
  crumbs,
  h1,
  intro,
  faqs,
  hero,
  lead,
  cta,
  children,
}: {
  path: string;
  crumbs: ReadonlyArray<Crumb>;
  h1: string;
  intro: string;
  faqs?: ReadonlyArray<Faq>;
  /** Renders this page type's hero from the shared base (H1, hero lede, path, breadcrumbs). */
  hero: (base: HeroBase) => React.ReactNode;
  /** First body element, above the rest of the intro (the direct answer block). Omitted or null: content/answers.ts pageAnswers[path], if any. */
  lead?: React.ReactNode;
  /** Closing CTA overrides (heading, and whether the "Tyres from" pill applies to this page). */
  cta?: { heading?: string; pill?: boolean };
  children: React.ReactNode;
}) {
  const trail = [{ name: 'Home', path: '/' }, ...crumbs];
  const { lede, rest } = splitIntro(intro);
  const answer = pageAnswers[path];
  return (
    <main id="main">
      <JsonLd data={pageJsonLd(path)} />
      <JsonLd data={breadcrumbJsonLd(trail)} />
      {faqs && faqs.length > 0 ? <JsonLd data={faqJsonLd(faqs)} /> : null}
      {hero({ h1, lede, source: path, breadcrumbs: <Breadcrumbs items={trail} tone="dark" /> })}
      <PageBody>
        {lead ?? (answer ? <AnswerBlock answer={answer} /> : null)}
        {rest ? (
          <p className="intro-rest max-w-[65ch] border-l-4 border-brand pl-4 text-[1.0625rem] leading-relaxed md:text-lg">
            {linkPhones(rest)}
          </p>
        ) : null}
        {children}
        <UpdatedOn path={path} />
        <PageCta source={path} {...cta} />
      </PageBody>
    </main>
  );
}
