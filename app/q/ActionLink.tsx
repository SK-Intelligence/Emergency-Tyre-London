// Full-width actions for the dispatcher pages (used one-handed on a phone). Server components only.
import { useId, type ReactNode } from 'react';

const svg = (children: ReactNode) => (
  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">
    {children}
  </svg>
);

export const DoneIcon = () => svg(<><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.8 2.8L16.5 9.5" /></>);
export const TrackIcon = () => svg(<path d="M3 11l18-8-8 18-2.2-7.8z" />);
export const AskIcon = () => svg(<><path d="M12 21s-7-5.6-7-11.5a7 7 0 0 1 14 0C19 15.4 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></>);
export const StarIcon = () => svg(<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" />);

const VARIANT = {
  primary: 'border-brand-strong bg-brand-strong text-white active:brightness-90',
  secondary: 'border-ink bg-white text-ink active:bg-surface',
};

/** 64px button-style link. The label is the accessible name; the hint is its description. */
export function ActionLink({ href, icon, label, hint, variant = 'secondary', rel }: {
  href: string; icon: ReactNode; label: string; hint?: string; variant?: keyof typeof VARIANT; rel?: string;
}) {
  const id = useId();
  return (
    <a
      href={href}
      rel={rel}
      aria-labelledby={`${id}l`}
      aria-describedby={hint ? `${id}h` : undefined}
      className={`flex min-h-16 w-full items-center gap-4 rounded-2xl border-2 px-4 py-2 no-underline ${VARIANT[variant]}`}
    >
      {icon}
      <span className="min-w-0">
        <span id={`${id}l`} className="block text-lg font-extrabold leading-tight">{label}</span>
        {hint ? <span id={`${id}h`} className="mt-0.5 block text-sm leading-snug">{hint}</span> : null}
      </span>
    </a>
  );
}
