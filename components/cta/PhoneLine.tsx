import { claim } from '@/lib/claims';
import { site } from '@/lib/config';

/**
 * Number as a tel: link. Phones: small reassurance line under Call now.
 * Desktop >= 768px: large selectable number (40px / 800 / tabular-nums).
 */
export function PhoneLine({ className = '' }: { className?: string }) {
  return (
    <p className={`phone-line m-0 text-center text-[0.9375rem] text-muted md:text-left ${className}`}>
      <a
        href={`tel:${site.phone.e164}`}
        className="phone-line-number inline-flex min-h-12 items-center font-extrabold text-ink underline-offset-4 [font-variant-numeric:tabular-nums] md:flex md:select-text md:text-[2.5rem] md:leading-tight md:no-underline"
      >
        {site.phone.display}
      </a>
      <span className="phone-line-note"> <span aria-hidden="true" className="md:hidden">&middot; </span>{claim('personAnswers247', 'phoneLine')}</span>
    </p>
  );
}
