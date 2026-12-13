import { hubSections } from '@/content/pages';
import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { ProseSection } from '@/components/content/ProseSection';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { ContactHero } from '@/components/content/heroes/CompanyHeroes';
import { claim, teamMessageText } from '@/lib/claims';
import { site } from '@/lib/config';
import { areasIndexMeta, contactMeta, m25IndexMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata(contactMeta);

export default function ContactPage() {
  return (
    <ContentPage
      path={contactMeta.path}
      crumbs={[{ name: 'Contact', path: contactMeta.path }]}
      h1={contactMeta.h1}
      intro={`Call ${site.phone.display} ${claim('personAnswers247', 'contactIntroLead')} If nobody picks up straight away, or you cannot talk, use "${teamMessageText('label')}" and answer four quick questions: the team will ring you back.`}
      hero={(base) => <ContactHero base={base} />}
    >
      <ProseSection heading="How to reach us">
        <p className="m-0 max-w-[65ch] text-[1.0625rem]">
          {site.name} is a mobile tyre fitting service. We come to you, so there is no garage to visit.
          {site.whatsappWaMe ? (
            <>
              {' '}You can also{' '}
              <a href={`https://wa.me/${site.whatsappWaMe}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center font-bold text-ink underline underline-offset-4">
                chat on WhatsApp
              </a>
              .
            </>
          ) : null}
        </p>
      </ProseSection>
      {hubSections.contact.map((section) => <ProseSection key={section.heading} heading={section.heading} body={section.body} />)}
      <RelatedLinks
        heading="Where we work"
        links={[
          { label: 'Mobile tyre fitting areas across London', href: areasIndexMeta.path },
          { label: 'M25 emergency tyre help by junction', href: m25IndexMeta.path },
          { label: 'Emergency tyre fitting questions answered', href: '/faq' },
        ]}
      />
    </ContentPage>
  );
}
