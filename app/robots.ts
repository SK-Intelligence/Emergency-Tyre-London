import type { MetadataRoute } from 'next';
import { isIndexable } from '@/lib/config';
import { AI_CRAWLERS } from '@/lib/crawlers';
import { ROBOTS_DISALLOW } from '@/lib/routes';
import { siteUrl } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  if (!isIndexable()) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    // rules[0] stays the `*` group. Named groups do not inherit it, so each repeats the disallows.
    rules: [
      { userAgent: '*', allow: '/', disallow: [...ROBOTS_DISALLOW] },
      ...Object.values(AI_CRAWLERS).map((ua) => ({ userAgent: [...ua], allow: '/', disallow: [...ROBOTS_DISALLOW] })),
    ],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
