export function EtaNote({ children, title = 'How quickly we get there' }: { children: React.ReactNode; title?: string }) {
  return (
    <section aria-label={title} className="eta-note rounded-xl border border-line p-4">
      <h2 className="m-0 mb-1 text-[1.125rem]">{title}</h2>
      <p className="m-0 text-[0.9375rem] text-muted">{children}</p>
    </section>
  );
}
