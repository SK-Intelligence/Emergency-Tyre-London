import { PhoneIcon } from '@/components/cta/icons';
import { site } from '@/lib/config';

/**
 * Phones only. Fixed 56px bar + safe-area inset. A same-height spacer is rendered in
 * normal flow so the footer is never covered and nothing shifts after paint.
 * Hidden while the chat sheet is open by globals.css: body:has(dialog[open]) .sticky-call
 */
export function StickyCallBar() {
  return (
    <>
      <div aria-hidden="true" className="md:hidden" style={{ height: 'calc(var(--sticky-call-h) + var(--safe-b))' }} />
      <aside
        data-cta="sticky"
        aria-label="Call us"
        className="sticky-call @container fixed inset-x-0 bottom-0 z-40 bg-brand-strong md:hidden"
        style={{ paddingBottom: 'var(--safe-b)', paddingLeft: 'var(--safe-l)', paddingRight: 'var(--safe-r)' }}
      >
        <a
          href={`tel:${site.phone.e164}`}
          className="flex items-center justify-center gap-3 overflow-hidden whitespace-nowrap text-xl font-extrabold text-white no-underline active:brightness-90"
          style={{ height: 'var(--sticky-call-h)' }}
        >
          <PhoneIcon />
          Call now
          <span className="hidden font-extrabold @min-[21rem]:inline [font-variant-numeric:tabular-nums]">{site.phone.display}</span>
        </a>
      </aside>
    </>
  );
}
