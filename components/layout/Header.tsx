import { TargetIcon } from '@/components/cta/icons';
import { claim } from '@/lib/claims';
import { site } from '@/lib/config';
import { MobileMenu } from './MobileMenu';
import { NAV_LINKS } from './nav';

export function Header() {
  const words = site.name.toUpperCase().split(' ');
  const split = Math.ceil(words.length / 2);
  return (
    <header
      className="site-header relative z-30 border-b border-line bg-white"
      style={{ paddingTop: 'var(--safe-t)' }}
    >
      <p
        className="m-0 flex min-h-9 items-center justify-center gap-2 bg-[#111] px-4 text-center text-[0.8125rem] font-bold text-white "
      >
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#22c55e]" />
        <span>24/7 emergency tyres · fitter on the way {claim('dispatchMinutes', 'stepShort')}</span>
      </p>
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-3 px-4">
        <a href="/" className="flex min-h-12 items-center gap-2 text-ink no-underline" aria-label={`${site.name} home`}>
          <TargetIcon className="shrink-0 text-brand" />
          <span className="text-[0.9375rem] font-extrabold leading-[1.05] tracking-wide">
            {words.slice(0, split).join(' ')}
            <br />
            {words.slice(split).join(' ')}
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
