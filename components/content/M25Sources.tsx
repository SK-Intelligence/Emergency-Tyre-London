import { m25References, type M25ReferenceId } from '@/content/factcheck';

/** Plain server-rendered evidence links; source IDs are checked with the content. */
export function M25Sources({ refs }: { refs: ReadonlyArray<M25ReferenceId> }) {
  return (
    <ul aria-label="Sources" className="mt-3 list-disc pl-5 text-sm text-muted">
      {refs.map((id) => (
        <li key={id}>
          <a href={m25References[id].source} className="underline underline-offset-4">{m25References[id].label}</a>
        </li>
      ))}
    </ul>
  );
}
