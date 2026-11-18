type LinkItem = { label: string; href: string };

/** Internal links (neighbours, hub, M25 ranges, services) as tappable tiles. Renders nothing when empty. */
export function RelatedLinks({ heading, links, headingLevel = 2 }: { heading: string; links: ReadonlyArray<LinkItem>; headingLevel?: 2 | 3 }) {
  if (links.length === 0) return null;
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <nav aria-label={heading} className="related-links">
      <H className="m-0 mb-3 text-[1.5rem] md:text-3xl">{heading}</H>
      <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((l) => (
          <li key={l.href}>
            <a
              href={l.href}
              className="flex min-h-12 h-full items-center justify-between gap-3 rounded-xl bg-surface px-4 py-2 text-[0.9375rem] font-extrabold leading-snug text-ink no-underline active:bg-line"
            >
              {l.label}
              <span aria-hidden="true" className="shrink-0 text-xl leading-none text-brand-strong">›</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
