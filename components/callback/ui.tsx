// Shared bits for the no-JS pages (/call-me-back, /call-me-back/sent, /q/*). Server components only.
// Same look as the chat sheet: 64px status badge, 800 headings, AAA brand-strong CTA, 48px+ targets.
import { PhoneIcon } from '@/components/cta/icons';
import { site } from '@/lib/config';

type Tone = 'ok' | 'bad' | 'muted' | 'info';

const TONE: Record<Tone, string> = {
  ok: 'bg-ok',
  bad: 'bg-brand-strong',
  muted: 'bg-muted',
  info: 'bg-ink',
};

export function StatusBadge({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className={`grid h-16 w-16 shrink-0 place-items-center rounded-full text-[2rem] font-extrabold leading-none text-white ${TONE[tone]}`}
    >
      {children}
    </span>
  );
}

export const CheckGlyph = () => (
  <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);

/** Phones: sits above the fixed Call bar (which is ~56px + safe inset). Desktop: no bar, plain padding. */
export const PAGE_MAIN =
  'mx-auto flex w-full max-w-xl flex-col px-4 pb-6 pt-6 min-h-[calc(100dvh-4.5rem-var(--sticky-call-h)-var(--safe-b))] md:min-h-0 md:pb-12 md:pt-10';

/** 56px outline tel: button. Secondary call action when another action is primary. */
export function OutlineCall({ label, className = '' }: { label: string; className?: string }) {
  return (
    <a
      href={`tel:${site.phone.e164}`}
      aria-label={`${label}: ${site.phone.display}`}
      className={`inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-2xl border-2 border-ink bg-white px-6 text-lg font-extrabold leading-tight text-ink no-underline active:bg-surface md:w-auto md:min-w-64 ${className}`}
    >
      <PhoneIcon />
      {label}
    </a>
  );
}

/** Quiet 48px text-link action (underlined). */
export const LINK_ACTION =
  'inline-flex min-h-12 items-center justify-center px-2 font-extrabold text-brand-strong underline underline-offset-4';

export const SOLID_BUTTON =
  'min-h-14 w-full rounded-2xl border-0 px-6 text-lg font-extrabold leading-tight text-white active:brightness-90';
