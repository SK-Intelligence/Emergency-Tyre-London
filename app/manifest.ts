import type { MetadataRoute } from 'next';
import { site } from '@/lib/config';

// display "browser": no install prompt, no service worker.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: site.name,
    short_name: 'Emergency Tyre',
    description: 'Emergency mobile tyre fitting in London and on the M25, 24/7.',
    start_url: '/',
    display: 'browser',
    background_color: '#ffffff',
    theme_color: '#D7141A',
    icons: [
      { src: '/icon.png', sizes: '512x512', type: 'image/png' },
      { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
