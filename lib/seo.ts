import type { Metadata } from 'next';
import { isIndexable, site } from './config';

/** Canonical origin. NEXT_PUBLIC_SITE_URL (local Lighthouse build) is honoured only off-Vercel. */
export function siteUrl(): string {
  const override = process.env.NEXT_PUBLIC_SITE_URL;
  if (!process.env.VERCEL_ENV && override) return override.replace(/\/$/, '');
  return site.domain;
}

export const robotsMeta = (): NonNullable<Metadata['robots']> =>
  isIndexable() ? { index: true, follow: true } : { index: false, follow: false };

export const socialImage = {
  url: '/opengraph-image',
  width: 1200,
  height: 630,
  alt: `${site.name}: emergency mobile tyre fitting${site.trust.tyresFromGbp ? ` from £${site.trust.tyresFromGbp}` : ''}, 24/7`,
};

type PageMeta = {
  title: string;
  description: string;
  /** Path starting with "/". */
  path: string;
  noindex?: boolean;
};

export function buildMetadata({ title, description, path, noindex }: PageMeta): Metadata {
  const url = path === '/' ? '/' : path.replace(/\/$/, '');
  return {
    // absolute: titles are already complete and < 60 chars; skip the layout's " | site name" template.
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    robots: noindex ? { index: false, follow: false } : robotsMeta(),
    openGraph: {
      type: 'website',
      locale: 'en_GB',
      siteName: site.name,
      title,
      description,
      url,
      images: [socialImage],
    },
    twitter: { card: 'summary_large_image', title, description, images: [socialImage] },
  };
}
