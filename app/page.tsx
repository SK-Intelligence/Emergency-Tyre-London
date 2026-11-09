import type { Metadata } from 'next';
import { AreasWeCover } from '@/components/home/AreasWeCover';
import { Hero } from '@/components/home/Hero';
import { HomeFaq } from '@/components/home/HomeFaq';
import { HowItWorks } from '@/components/home/HowItWorks';
import { Reviews } from '@/components/home/Reviews';
import { SafetyNote } from '@/components/home/SafetyNote';
import { JsonLd } from '@/components/seo/JsonLd';
import { faqJsonLd } from '@/lib/jsonld';
import { buildMetadata } from '@/lib/seo';
import { HOME_FAQS } from '@/components/home/homeData';

export const metadata: Metadata = buildMetadata({
  title: 'Emergency Mobile Tyre Fitting London, 24/7',
  description:
    'Flat or blown tyre in London or on the M25? A mobile fitter comes to you, 24/7. Call now or tap for a callback.',
  path: '/',
});

export default function Home() {
  return (
    <main id="main">
      <JsonLd data={faqJsonLd(HOME_FAQS)} />
      <Hero />
      <SafetyNote />
      <HowItWorks />
      <AreasWeCover />
      <Reviews />
      <HomeFaq />
    </main>
  );
}
