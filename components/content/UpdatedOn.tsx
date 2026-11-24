import { allPages } from '@/lib/routes';

const fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/London' });

/** Visible "Updated" date: the page's own updatedOn only (the same value as its JSON-LD dateModified). */
export function UpdatedOn({ path, wrapperClassName }: { path: string; /** Optional layout wrapper, rendered only with the date. */ wrapperClassName?: string }) {
  const updatedOn = allPages.find((p) => p.path === path)?.updatedOn;
  if (!updatedOn) return null;
  const line = (
    <p className={`updated-on ${wrapperClassName ? 'm-0' : 'mt-2 mb-6'} text-[0.9375rem] text-muted`}>
      Updated <time dateTime={updatedOn}>{fmt.format(new Date(updatedOn))}</time>
    </p>
  );
  return wrapperClassName ? <div className={wrapperClassName}>{line}</div> : line;
}
