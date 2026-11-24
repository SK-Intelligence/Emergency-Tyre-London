import { allPages } from '@/lib/routes';

const fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });

/** Visible "Updated" date: the page's own updatedOn only (the same value as its JSON-LD dateModified). */
export function UpdatedOn({ path }: { path: string }) {
  const updatedOn = allPages.find((p) => p.path === path)?.updatedOn;
  if (!updatedOn) return null;
  return (
    <p className="updated-on m-0 text-[0.9375rem] text-muted">
      Updated <time dateTime={updatedOn}>{fmt.format(new Date(updatedOn))}</time>
    </p>
  );
}
