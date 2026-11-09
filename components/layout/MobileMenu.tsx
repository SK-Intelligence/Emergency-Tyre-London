import { site } from '@/lib/config';
import { NAV_LINKS } from './nav';

/** Native <details> menu: no JS. Panel is full width under the header. */
export function MobileMenu() {
  return (
    <details className="mobile-menu group lg:hidden">
      <summary
        aria-label="Menu"
        className="flex size-12 cursor-pointer list-none items-center justify-center rounded-xl [&::-webkit-details-marker]:hidden"
      >
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
          <path className="group-open:hidden" d="M4 7h16M4 12h16M4 17h16" />
          <path className="hidden group-open:block" d="M6 6l12 12M18 6L6 18" />
        </svg>
      </summary>
      <nav
        aria-label="Main"
        className="absolute inset-x-0 top-full border-b border-line bg-white px-4 pb-4 shadow-lg"
        style={{ paddingLeft: 'max(1rem, var(--safe-l))', paddingRight: 'max(1rem, var(--safe-r))' }}
      >
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="flex min-h-12 items-center rounded-xl px-3 text-lg font-extrabold text-ink no-underline active:bg-surface">
                {l.label}
              </a>
            </li>
          ))}
          <li>
            <a
              href={`tel:${site.phone.e164}`}
              className="flex min-h-12 items-center rounded-xl bg-surface px-3 text-lg font-extrabold text-ink no-underline [font-variant-numeric:tabular-nums]"
            >
              Call {site.phone.display}
            </a>
          </li>
        </ul>
      </nav>
    </details>
  );
}
