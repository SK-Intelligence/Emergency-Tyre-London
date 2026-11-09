import type { ReactNode } from 'react';
import { site } from '@/lib/config';

/** Wraps every occurrence of the business number in plain copy with a tel: link, so it is tappable on phones. */
export function linkPhones(text: string): ReactNode {
  const parts = text.split(site.phone.display);
  if (parts.length === 1) return text;
  return parts.flatMap((part, i) =>
    i === 0
      ? [part]
      : [
          <a key={i} href={`tel:${site.phone.e164}`} className="whitespace-nowrap font-extrabold text-ink underline">
            {site.phone.display}
          </a>,
          part,
        ],
  );
}
