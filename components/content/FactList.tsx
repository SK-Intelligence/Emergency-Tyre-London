/** Named roads / landmarks list for area pages. Renders nothing when empty. */
export function FactList({ heading, items, headingLevel = 2 }: { heading: string; items: ReadonlyArray<string>; headingLevel?: 2 | 3 }) {
  if (items.length === 0) return null;
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <section className="fact-list">
      <H className="m-0 mb-3 text-[1.5rem] md:text-3xl">{heading}</H>
      <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
        {items.map((it) => (
          <li key={it} className="rounded-xl bg-surface px-4 py-3 text-[0.9375rem] font-extrabold">{it}</li>
        ))}
      </ul>
    </section>
  );
}
