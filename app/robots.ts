import type { MetadataRoute } from 'next';
import { isIndexable } from '@/lib/config';
import { EXCLUDED_PREFIXES } from '@/lib/routes';
import { siteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  if (!isIndexable()) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: [...EXCLUDED_PREFIXES] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
