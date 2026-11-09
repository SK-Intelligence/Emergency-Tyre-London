// STUB (Lane 0). Lane B replaces the body (JS intercept, idle prefetch of the sheet).
// The signature is frozen: <QuickHelpLauncher source variant />.
import type { ReactNode } from 'react';

export type QuickHelpLauncherProps = {
  /** Page the request starts from, e.g. "/" or "/mobile-tyre-fitting/barnet". */
  source: string;
  variant: 'outline' | 'text';
  className?: string;
  children?: ReactNode;
};

export function QuickHelpLauncher({ source, variant, className, children }: QuickHelpLauncherProps) {
  return (
    <a
      href={`/call-me-back?from=${encodeURIComponent(source)}`}
      data-quick-help-variant={variant}
      className={className}
    >
      {children ?? "Can't talk? We'll call you"}
    </a>
  );
}
