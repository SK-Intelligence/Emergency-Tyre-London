type Crumb = { name: string; path: string };

/**
 * Visible breadcrumb trail. Pair with breadcrumbJsonLd() from lib/jsonld.ts using the same items.
 * `tone="dark"` sits on the solid strip at the top of the dark page hero (white text, AA on #111).
 */
export function Breadcrumbs({ items, tone = 'light' }: { items: ReadonlyArray<Crumb>; tone?: 'light' | 'dark' }) {
  const dark = tone === 'dark';
  return (
    <nav aria-label="Breadcrumb" className={`mx-auto max-w-6xl px-4 ${dark ? 'pt-1' : 'pt-3'}`}>
      <ol className={`m-0 flex list-none flex-wrap items-center p-0 text-[0.875rem] ${dark ? 'text-white/75' : 'text-muted'}`}>
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={c.path} className="flex items-center">
              {last ? (
                <span aria-current="page" className={`${dark ? 'py-1.5 md:py-3' : 'py-3'} font-extrabold ${dark ? 'text-white' : 'text-ink'}`}>{c.name}</span>
              ) : (
                <>
                  <a
                    href={c.path}
                    className={`flex min-h-12 min-w-11 items-center justify-center pr-1 underline underline-offset-4 ${dark ? 'text-white/85 decoration-white/40' : 'text-muted'}`}
                  >
                    {c.name}
                  </a>
                  <span aria-hidden="true" className="px-1">/</span>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
