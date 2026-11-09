import { site } from '@/lib/config';
import { PhoneIcon } from './icons';

type Props = {
  className?: string;
  /** Visible label; the tel: link always carries the number in its accessible name. */
  label?: string;
};

/** Primary CTA. Background is --color-brand-strong so white text is AAA (7.4:1) in glare. */
export function CallNowButton({ className = '', label = 'Call now' }: Props) {
  return (
    <a
      href={`tel:${site.phone.e164}`}
      aria-label={`${label}: ${site.phone.display}`}
      className={`call-now inline-flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl bg-brand-strong px-6 text-[1.375rem] font-extrabold leading-none text-white no-underline active:brightness-90 md:w-auto md:min-w-64 ${className}`}
    >
      <PhoneIcon />
      {label}
    </a>
  );
}
