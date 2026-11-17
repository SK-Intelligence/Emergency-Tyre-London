import { site } from '@/lib/config';
import { ClockTyreMark } from './ClockTyreMark';
import { MobileMenu } from './MobileMenu';
import { NAV_LINKS } from './nav';

export function Header() {
  return (
    <header
      className="site-header relative z-30 border-b border-line bg-white"
      style={{ paddingTop: 'var(--safe-t)' }}
    >
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-3 px-4">
        <a href="/" className="flex min-h-12 items-center gap-2 text-ink no-underline" aria-label={`${site.name} home`}>
          <ClockTyreMark size={44} className="shrink-0" />
          <span aria-hidden="true" className="text-[0.9375rem] font-extrabold leading-[1.05] tracking-wide">
            24/7 EMERGENCY
            <br />
            <span className="text-brand-strong">TYRES LONDON</span>
          </span>
        </a>
        <div className="ml-auto flex items-center justify-end gap-1">
          <nav aria-label="Primary" className="ml-6 hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href} className="flex min-h-12 items-center rounded-lg px-3 font-extrabold text-ink no-underline hover:bg-surface">
                {l.label}
              </a>
            ))}
            <a
              href={`tel:${site.phone.e164}`}
              className="ml-2 flex min-h-12 items-center rounded-xl bg-brand-strong px-4 font-extrabold text-white no-underline [font-variant-numeric:tabular-nums]"
            >
              {site.phone.display}
            </a>
          </nav>
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}
