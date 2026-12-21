import { site } from '@/lib/config';
import { PhoneIcon } from './icons';

type Props = {
  className?: string;
  /** Visible label; the tel: link always carries the number in its accessible name. */
  label?: string;
  /** Show "Tyres from £X" under the label (hidden while tyresFromGbp is null). Off where the figure does not apply. */
  price?: boolean;
};

/** Primary CTA. Background is --color-brand-strong so white text is AAA (7.4:1) in glare. */
export function CallNowButton({ className = '', label = 'Call now', price = false }: Props) {
  const from = price ? site.trust.tyresFromGbp : null;
  return (
    <a
      href={`tel:${site.phone.e164}`}
      aria-label={`${label}: ${site.phone.display}${from ? `. Tyres from £${from}` : ''}`}
      className={`call-now inline-flex min-h-16 w-full items-center justify-center rounded-2xl bg-brand-strong px-6 text-[1.375rem] font-extrabold leading-none text-white no-underline active:brightness-90 md:w-auto md:min-w-64 ${from ? 'flex-col gap-1.5 py-2.5' : 'gap-3'} ${className}`}
    >
      <span className="inline-flex items-center gap-3">
        <PhoneIcon />
        {label}
      </span>
      {from ? (
        <span className="text-[0.9375rem] font-extrabold leading-none tracking-wide text-white">
          Tyres from £{from}
          {site.trust.noHiddenFees ? ' · no hidden fees' : ''}
        </span>
      ) : null}
    </a>
  );
}
