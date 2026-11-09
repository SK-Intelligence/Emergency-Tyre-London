import { Breadcrumbs } from '@/components/content/Breadcrumbs';
import { PageBody } from '@/components/content/PageBody';
import { PageCta } from '@/components/content/PageCta';
import { PageHero } from '@/components/content/PageHero';
import { JsonLd } from '@/components/seo/JsonLd';
import type { Faq } from '@/content/types';
import { breadcrumbJsonLd, faqJsonLd } from '@/lib/jsonld';

type Crumb = { name: string; path: string };

/**
 * Shared page frame: breadcrumbs (UI + JSON-LD), FAQPage JSON-LD built from the same `faqs`
 * array the page renders, hero with Call now + callback near the top, CTA after the content.
 */
export function ContentPage({
  path,
  crumbs,
  h1,
  intro,
  faqs,
  children,
}: {
  path: string;
  crumbs: ReadonlyArray<Crumb>;
  h1: string;
  intro: string;
  faqs?: ReadonlyArray<Faq>;
  children: React.ReactNode;
}) {
  const trail = [{ name: 'Home', path: '/' }, ...crumbs];
  return (
    <main id="main">
      <JsonLd data={breadcrumbJsonLd(trail)} />
      {faqs && faqs.length > 0 ? <JsonLd data={faqJsonLd(faqs)} /> : null}
      <Breadcrumbs items={trail} />
      <PageHero h1={h1} intro={intro} source={path} />
      <PageBody>
        {children}
        <PageCta source={path} />
      </PageBody>
    </main>
  );
}
