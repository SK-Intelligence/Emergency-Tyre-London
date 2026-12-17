'use client';
// "Where do I find it?" disclosure around the compact finder: in the chat's tyre-size field and under the
// tyre-size guide's hero. Native <details>, so it opens with JavaScript off too; the only script is the
// consent-gated tyre_size_help_open event (refused inside the chat sheet, see lib/ga-events.ts).
import { ctaSource, pageContext, trackGaEvent } from '@/lib/ga-events';
import { TyreSizeSteps } from './TyreSizeSteps';

export function TyreSizeHelp({ summary, className = '', summaryClassName = '' }: { summary: string; className?: string; summaryClassName?: string }) {
  return (
    <details
      className={`group ${className}`}
      onToggle={(e) => {
        const el = e.currentTarget;
        if (el.open) trackGaEvent('tyre_size_help_open', { cta_source: ctaSource(el), ...pageContext(location.pathname) });
      }}
    >
      <summary
        className={`flex min-h-12 cursor-pointer list-none items-center gap-2 font-extrabold underline underline-offset-4 [&::-webkit-details-marker]:hidden ${summaryClassName}`}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false" className="size-4 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none">
          <path fill="currentColor" d="M7 4.5 13 10l-6 5.5z" />
        </svg>
        {summary}
      </summary>
      <div className="pt-1">
        <TyreSizeSteps variant="compact" headingLevel={3} />
      </div>
    </details>
  );
}
