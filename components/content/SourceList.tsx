type Source = { label: string; url: string };

const host = (url: string) => new URL(url).hostname.replace(/^www\./, '');

/**
 * Where a page's facts come from: a short numbered list after the content. Each row is a full-width link
 * (48px tall on phones) showing the publisher's domain, so a reader can see it is gov.uk or a tyre maker
 * before tapping.
 */
export function SourceList({ sources, heading = 'Sources' }: { sources: ReadonlyArray<Source>; heading?: string }) {
  if (sources.length === 0) return null;
  return (
    <section aria-labelledby="sources-h2" className="source-list">
      <h2 id="sources-h2" className="m-0 mb-3 text-[1.25rem] md:text-2xl">
        {heading}
      </h2>
      <ol className="m-0 list-none divide-y divide-line rounded-xl border border-line p-0 md:max-w-[70ch]">
        {sources.map((s, i) => (
          <li key={s.url}>
            <a href={s.url} rel="noopener" className="flex min-h-12 items-baseline gap-3 px-4 py-3 text-ink no-underline hover:bg-surface">
              <span aria-hidden="true" className="w-5 shrink-0 text-[0.8125rem] font-extrabold text-muted [font-variant-numeric:tabular-nums]">
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-[0.9375rem] font-bold leading-snug underline decoration-line underline-offset-4">{s.label}</span>
                <span className="block text-[0.8125rem] text-muted">{host(s.url)}</span>
              </span>
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
}
