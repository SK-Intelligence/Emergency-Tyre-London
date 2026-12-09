import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ContentPage } from '@/components/content/ContentPage';
import { ProseSection } from '@/components/content/ProseSection';
import { AboutHero } from '@/components/content/heroes/CompanyHeroes';
import { formatLegal } from '@/lib/address';
import { site } from '@/lib/config';
import { aboutEnabled, registeredOffice } from '@/lib/registered-office';
import { aboutMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

export const metadata: Metadata = buildMetadata(aboutMeta);
export default function AboutPage() {
  if (!aboutEnabled() || !site.about || !registeredOffice) notFound();
  return (
    <ContentPage path="/about" crumbs={[{ name: 'About', path: '/about' }]} h1={aboutMeta.h1} intro={site.about.intro} hero={(base) => <AboutHero base={base} />}>
      <ProseSection heading="The company behind the service">
        <p className="m-0 max-w-[65ch] text-[1.0625rem] leading-relaxed">{site.name} is operated by {site.legalName}. Company number: {site.companyNo}.</p>
        <p className="mb-0 mt-3 max-w-[65ch] text-[1.0625rem] leading-relaxed">Registered in {site.registrationJurisdiction}. Registered office: {formatLegal(registeredOffice)}.</p>
        <p className="mb-0 mt-3 max-w-[65ch] text-[1.0625rem] leading-relaxed">The registered office is the company’s legal address. Mobile fitting is arranged at your vehicle’s suitable location; this is not a customer drop-in garage.</p>
        <a className="inline-flex min-h-12 items-center font-extrabold underline underline-offset-4" href={`https://find-and-update.company-information.service.gov.uk/company/${site.companyNo}`}>View the company record on Companies House</a>
      </ProseSection>
      <ProseSection heading="How we help" body={site.about.body} />
      <ProseSection heading="Coverage and arrival times">
        <p className="m-0 max-w-[65ch] text-[1.0625rem] leading-relaxed">Choose the <a href="/mobile-tyre-fitting" className="underline underline-offset-4">London area where the car is stopped</a>, or use the <a href="/emergency-tyre/m25" className="underline underline-offset-4">M25 junction guide</a> for motorway safety and meeting arrangements.</p>
      </ProseSection>
    </ContentPage>
  );
}
