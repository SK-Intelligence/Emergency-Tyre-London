/** Spaced content column under the page hero. */
export function PageBody({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-6xl space-y-10 px-4 pb-12 pt-8 md:pt-12">{children}</div>;
}
