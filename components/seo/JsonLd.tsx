import { jsonLdString } from '@/lib/jsonld';

export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      // Server-rendered; "<" is escaped in jsonLdString.
      dangerouslySetInnerHTML={{ __html: jsonLdString(data) }}
    />
  );
}
