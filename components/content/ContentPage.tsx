import { Breadcrumbs } from '@/components/content/Breadcrumbs';
import { PageBody } from '@/components/content/PageBody';
import { PageCta } from '@/components/content/PageCta';
import { PageHero } from '@/components/content/PageHero';
import { JsonLd } from '@/components/seo/JsonLd';
import type { Faq } from '@/content/types';
import { breadcrumbJsonLd, faqJsonLd } from '@/lib/jsonld';
import { linkPhones } from './linkPhones';
import { splitIntro } from './splitIntro';

type Crumb = { name: string; path: string };

/**
 * Shared page frame: breadcrumbs (UI + JSON-LD), FAQPage JSON-LD built from the same `faqs`
 * array the page renders, dark hero (same look as home) with Call now + callback near the top,
 * the rest of the intro as the opening card of the body, CTA after the content.
 */
export function ContentPage({
  path,
  crumbs,
  h1,
  intro,
  faqs,
  outsideLondon,
  children,
}: {
  path: string;
  crumbs: ReadonlyArray<Crumb>;
  h1: string;
  intro: string;
  faqs?: ReadonlyArray<Faq>;
  /** Area pages beyond Greater London (hides London-arrival wording in the hero). */
  outsideLondon?: boolean;
  children: React.ReactNode;
}) {
  const trail = [{ name: 'Home', path: '/' }, ...crumbs];
  const { lede, rest } = splitIntro(intro);
  return (
    <main id="main">
      <JsonLd data={breadcrumbJsonLd(trail)} />
      {faqs && faqs.length > 0 ? <JsonLd data={faqJsonLd(faqs)} /> : null}
      <PageHero h1={h1} lede={lede} source={path} outsideLondon={outsideLondon} breadcrumbs={<Breadcrumbs items={trail} tone="dark" />} />
      <PageBody>
        {rest ? (
          <p className="intro-rest m-0 max-w-[65ch] border-l-4 border-brand pl-4 text-[1.0625rem] leading-relaxed md:text-lg">
            {linkPhones(rest)}
          </p>
        ) : null}
        {children}
        <PageCta source={path} />
      </PageBody>
    </main>
  );
}
