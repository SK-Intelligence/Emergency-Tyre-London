import type { MetadataRoute } from 'next';
import { allPages, contentLastModified } from '@/lib/routes';
import { siteUrl } from '@/lib/seo';

/** Every indexable content URL. Excluded paths (/call-me-back*, /q/*, /__preview*, /api/*) are never in allPages. */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = siteUrl();
  return allPages.map((p) => ({
    url: p.path === '/' ? url : `${url}${p.path}`,
    lastModified: contentLastModified,
  }));
}
