type LinkItem = { label: string; href: string };

/** Chip list of internal links (neighbours, hub, M25 ranges, services). Renders nothing when empty. */
export function RelatedLinks({ heading, links, headingLevel = 2 }: { heading: string; links: ReadonlyArray<LinkItem>; headingLevel?: 2 | 3 }) {
  if (links.length === 0) return null;
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <nav aria-label={heading} className="related-links">
      <H className="m-0 mb-3 text-[1.5rem] md:text-3xl">{heading}</H>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {links.map((l) => (
          <li key={l.href}>
            <a href={l.href} className="flex min-h-12 items-center rounded-full bg-surface px-4 text-[0.9375rem] font-extrabold text-ink no-underline active:bg-line">
              {l.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
