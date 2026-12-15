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
import { AnswerBlock } from '@/components/content/AnswerBlock';
import { UpdatedOn } from '@/components/content/UpdatedOn';
import { JsonLd } from '@/components/seo/JsonLd';
import { pageAnswers } from '@/content/answers';
import { faqJsonLd, pageJsonLd } from '@/lib/jsonld';
import { homeMeta } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';
import { HOME_FAQS } from '@/components/home/homeData';

// Hourly ISR so the Google rating/reviews (lib/google-reviews.ts) refresh at runtime, where the real
// GOOGLE_PLACES_API_KEY is available (CI's prebuilt build only sees Vercel's sensitive-value placeholder).
// The Places fetch itself stays cached for 24h, so this is still about one Places call a day.
export const revalidate = 3600;


export const metadata: Metadata = buildMetadata({
  title: homeMeta.title,
  description: homeMeta.description,
  path: '/',
});

export default function Home() {
  const answer = pageAnswers['/'];
  return (
    <main id="main">
      <JsonLd data={pageJsonLd('/')} />
      <JsonLd data={faqJsonLd(HOME_FAQS)} />
      <Hero />
      <Reviews />
      {answer ? (
        <div className="mx-auto mt-6 max-w-6xl px-4">
          <AnswerBlock answer={answer} />
        </div>
      ) : null}
      <SafetyNote />
      <HowItWorks />
      <OurTeam />
      <BlowoutGallery />
      <HomeServices />
      <TyreRange />
      <AreasWeCover />
      <HomeGuides />
      <HomeFaq />
      <UpdatedOn path="/" wrapperClassName="mx-auto max-w-6xl px-4 pb-10 md:max-w-3xl" />
    </main>
  );
}
