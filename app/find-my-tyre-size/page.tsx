import type { Metadata } from 'next';
import { ContentPage } from '@/components/content/ContentPage';
import { RelatedLinks } from '@/components/content/RelatedLinks';
import { FinderHero } from '@/components/tyre-size/FinderHero';
import { findSizeMeta, guideMeta, pageMeta, servicePath } from '@/lib/routes';
import { buildMetadata } from '@/lib/seo';

const path = findSizeMeta.path;

export const metadata: Metadata = buildMetadata(pageMeta(path));

const INTRO =
  'Asked for your tyre size and not sure where to look? It takes about 30 seconds, and you don’t need to know what the numbers mean. ' +
  'Read the size out to us on the call so the fitter can bring a matching tyre. If you can’t find it, call anyway and we’ll help you work it out.';

const SECTIONS: ReadonlyArray<{ heading: string; body: React.ReactNode }> = [
  {
    heading: 'Why we ask for the size',
    body: 'Tyres come in hundreds of sizes, and the size decides which one the fitter loads before setting off. Reading it to us means fewer questions on the call and a better chance the tyre on the van fits first time.',
  },
  {
    heading: 'Vans, low-profile and run-flat tyres',
    body: (
      <>
        A van tyre ends in C (for commercial), as in 215/65 R16C, and often has two load numbers such as 109/107T. Low-profile performance tyres
        may show ZR, as in 225/40 ZR18. Run-flat tyres carry an extra marking on the wall. Tell us everything you can see on that row; the{' '}
        <a href={guideMeta.path} className="font-extrabold text-ink underline underline-offset-4">
          tyre size guide
        </a>{' '}
        explains each part.
      </>
    ),
  },
];

export default function FindMyTyreSizePage() {
  return (
    <ContentPage
      path={path}
      crumbs={[
        { name: 'Tyre size guide', path: guideMeta.path },
        { name: 'Find my tyre size', path },
      ]}
      h1={findSizeMeta.h1}
      intro={INTRO}
      cta={{ heading: 'Got your size? Call us', pill: false }}
      hero={(base) => <FinderHero base={base} />}
    >
      {SECTIONS.map((s) => (
        <section key={s.heading} className="prose-section">
          <h2 className="m-0 mb-3 text-[1.5rem] md:text-3xl">{s.heading}</h2>
          <p className="m-0 max-w-[65ch] text-[1.0625rem] leading-relaxed">{s.body}</p>
        </section>
      ))}
      <RelatedLinks
        heading="Related"
        links={[
          { label: 'How to read your tyre size', href: guideMeta.path },
          { label: 'Van tyre fitting (up to 3.5 t)', href: servicePath('van-tyres') },
          { label: 'Run-flat tyre replacement', href: servicePath('run-flat-tyres') },
          { label: 'Mobile puncture repair', href: servicePath('puncture-repair') },
        ]}
      />
    </ContentPage>
  );
}
