/**
 * Heading + body copy block. Body is a plain string (paragraphs split on blank lines) or children.
 * String bodies sit in a surface card (the home services-card look) so long copy reads in blocks.
 */
export function ProseSection({ heading, body, children, headingLevel = 2, id }: { heading?: string; body?: string; children?: React.ReactNode; headingLevel?: 2 | 3; id?: string }) {
  const H = headingLevel === 2 ? 'h2' : 'h3';
  return (
    <section id={id} className="prose-section scroll-mt-28">
      {heading ? <H className="m-0 mb-3 text-[1.5rem] md:text-3xl">{heading}</H> : null}
      {body ? (
        <div className="rounded-xl bg-surface px-4 py-4 md:max-w-[70ch] md:p-6 [&>p:last-child]:mb-0">
          {body.split(/\n{2,}/).map((p) => (
            <p key={p} className="mb-3 mt-0 max-w-[65ch] text-[1.0625rem] leading-relaxed">{p}</p>
          ))}
        </div>
      ) : null}
      {children}
    </section>
  );
}
