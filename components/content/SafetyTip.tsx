export function SafetyTip({ children, title = 'Safety tip' }: { children: React.ReactNode; title?: string }) {
  return (
    <aside aria-label={title} className="rounded-xl bg-warn-bg px-4 py-3 text-[0.9375rem] leading-snug text-warn-ink">
      <strong>{title}: </strong>
      {children}
    </aside>
  );
}
