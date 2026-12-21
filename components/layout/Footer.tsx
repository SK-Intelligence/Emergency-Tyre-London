import { WhatsAppButton } from '@/components/cta/WhatsAppButton';
import { claim } from '@/lib/claims';
import { site } from '@/lib/config';
import { aboutEnabled } from '@/lib/registered-office';

const LINKS = [
  { href: '/mobile-tyre-fitting', label: 'Areas' },
  { href: '/services', label: 'Services' },
  { href: '/emergency-tyre/m25', label: 'M25' },
  { href: '/prices', label: 'Prices' },
  { href: '/safety', label: 'Safety' },
  { href: '/tyre-size-guide', label: 'Tyre size guide' },
  { href: '/faq', label: 'FAQ' },
  { href: '/contact', label: 'Contact' },
  ...(aboutEnabled() ? [{ href: '/about', label: 'About' }] : []),
  { href: '/privacy', label: 'Privacy' },
] as const;

/** NAP block: every optional fact (WhatsApp, company no., address) renders only when set. */
export function Footer({ children }: { children?: React.ReactNode }) {
  return (
    <footer className="site-footer bg-footer text-white">
      <div className="mx-auto max-w-6xl px-4 pb-8 pt-8">
        <p className="m-0 text-[0.8125rem] font-extrabold tracking-[0.12em]">{site.name.toUpperCase()}</p>
        <p className="mb-2 mt-3 text-[2rem] font-extrabold leading-tight [font-variant-numeric:tabular-nums]">
          <a href={`tel:${site.phone.e164}`} className="inline-flex min-h-12 items-center text-white no-underline">
            {site.phone.display}
          </a>
        </p>
        {site.trust.tyresFromGbp ? (
          <p className="m-0 mb-1 text-[1.125rem] font-extrabold text-white">
            Tyres fitted from £{site.trust.tyresFromGbp} <span className="font-semibold text-[#d5d8dd]">&middot; 24/7 {claim('bankHolidays', 'tile')}</span>
          </p>
        ) : null}
        <p className="m-0 text-[0.9375rem] text-[#d5d8dd]">
          Open 24 hours, 7 days &middot; Mobile tyre fitting in London, the M25 and surrounding towns
        </p>
        {site.trust.payments.length ? (
          <p className="mt-2 text-[0.9375rem] text-[#d5d8dd]">We accept {site.trust.payments.join(' · ')}</p>
        ) : null}
        {site.whatsappDisplay ? (
          <p className="mt-2 text-[0.9375rem] text-[#d5d8dd]">
            <WhatsAppButton variant="link" />
          </p>
        ) : null}
        <p className="mt-2 text-[0.9375rem] text-[#d5d8dd]">
          {/* Private page (noindex, not in the sitemap), so it sits outside the indexable footer nav. */}
          <a href="/send-location" rel="nofollow" className="inline-flex min-h-12 items-center font-extrabold text-white underline underline-offset-4">
            Send us your location
          </a>
        </p>
        <nav aria-label="Footer" className="mt-4">
          <ul className="m-0 flex list-none flex-wrap gap-x-2 p-0">
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="flex min-h-12 items-center px-1 pr-3 font-extrabold text-white underline underline-offset-4">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <p className="mb-0 mt-3 text-[0.8125rem] text-[#b8bcc3]">
          &copy; {site.name}
          {site.legalName ? <> &middot; Operated by {site.legalName}</> : null}
          {site.companyNo ? <> &middot; Company no. {site.companyNo}</> : null}
          {site.registrationJurisdiction ? <> &middot; Registered in {site.registrationJurisdiction}</> : null}
        </p>
        {children}
      </div>
    </footer>
  );
}
