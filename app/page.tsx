import type { Metadata } from 'next';
import { AreasWeCover } from '@/components/home/AreasWeCover';
import { HomeServices } from '@/components/home/HomeServices';
import { HomeGuides } from '@/components/home/HomeGuides';
import { Hero } from '@/components/home/Hero';
import { HomeFaq } from '@/components/home/HomeFaq';
import { HowItWorks } from '@/components/home/HowItWorks';
import { TyreRange } from '@/components/home/TyreRange';
import { OurTeam } from '@/components/home/OurTeam';
import { BlowoutGallery } from '@/components/home/BlowoutGallery';
import { Reviews } from '@/components/home/Reviews';
import { SafetyNote } from '@/components/home/SafetyNote';
import { JsonLd } from '@/components/seo/JsonLd';
import { faqJsonLd } from '@/lib/jsonld';
import { homeMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';
import { HOME_FAQS } from '@/components/home/homeData';

export const metadata: Metadata = buildMetadata({
  title: homeMeta.title,
  description: homeMeta.description,
  path: '/',
});

export default function Home() {
  return (
    <main id="main">
      <JsonLd data={faqJsonLd(HOME_FAQS)} />
      <Hero />
      <SafetyNote />
      <HowItWorks />
      <OurTeam />
      <BlowoutGallery />
      <HomeServices />
      <TyreRange />
      <AreasWeCover />
      <HomeGuides />
      <Reviews />
      <HomeFaq />
    </main>
  );
}
