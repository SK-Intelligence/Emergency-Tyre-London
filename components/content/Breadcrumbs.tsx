type Crumb = { name: string; path: string };

/** Visible breadcrumb trail. Pair with breadcrumbJsonLd() from lib/jsonld.ts using the same items. */
export function Breadcrumbs({ items }: { items: ReadonlyArray<Crumb> }) {
  return (
    <nav aria-label="Breadcrumb" className="mx-auto max-w-6xl px-4 pt-3">
      <ol className="m-0 flex list-none flex-wrap items-center p-0 text-[0.875rem] text-muted">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <li key={c.path} className="flex items-center">
              {last ? (
                <span aria-current="page" className="py-3 font-extrabold text-ink">{c.name}</span>
              ) : (
                <>
                  <a href={c.path} className="flex min-h-12 items-center pr-1 text-muted underline underline-offset-4">{c.name}</a>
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
