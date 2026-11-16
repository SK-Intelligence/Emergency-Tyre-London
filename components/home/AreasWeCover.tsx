import { areas } from '@/content/areas';
import { m25Ranges } from '@/content/m25';
import { homeSections } from '@/content/pages';
import { areaPath, m25Path } from '@/lib/routes';

export function AreasWeCover() {
  const links = [...areas.map((a) => ({ href: areaPath(a.slug), label: a.name })), ...m25Ranges.map((r) => ({ href: m25Path(r.slug), label: `M25 ${r.name}` }))];
  return (
    <section aria-labelledby="areas-h2" className="mx-auto max-w-6xl px-4 pt-8">
      <h2 id="areas-h2" className="m-0 mb-3 text-[1.5rem] md:text-3xl">{homeSections.coverage.heading}</h2>
      <p className="mt-0 max-w-[65ch] text-[1.0625rem] leading-relaxed">{homeSections.coverage.body}</p>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {links.map((a) => (
          <li key={a.href}><a href={a.href} className="flex min-h-12 items-center rounded-full bg-surface px-4 text-[0.9375rem] font-extrabold text-ink no-underline active:bg-line">{a.label}</a></li>
        ))}
      </ul>
    </section>
  );
}
