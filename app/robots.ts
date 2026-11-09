import type { MetadataRoute } from 'next';
import { isIndexable } from '@/lib/config';
import { ROBOTS_DISALLOW } from '@/lib/routes';
import { siteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  if (!isIndexable()) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: [...ROBOTS_DISALLOW] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
