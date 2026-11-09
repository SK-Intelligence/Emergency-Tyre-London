'use client';
import { formatMmSs } from '@/lib/timer';
import type { TimerView } from './types';

const R = 84;
const C = 2 * Math.PI * R;

/** Polite announcement text; only changes on the cadence (every minute, then 60 s, 30 s, zero). */
function announcement(t: TimerView): string {
  if (t.phase === 'zero') return "Any second now, we're dialling you.";
  if (t.phase !== 'counting') return '';
  const s = t.remainingSec;
  if (s > 60) {
    const m = Math.ceil(s / 60);
    return `About ${m} minutes until we call you.`;
  }
  return s > 30 ? 'About one minute until we call you.' : 'About 30 seconds until we call you.';
}

/** Design 1 palette: brand-red arc on a light track, mm:ss in the middle. Hidden by the parent when phase is none or escalated. */
export function CountdownRing({ timer }: { timer: TimerView }) {
  const zero = timer.phase === 'zero';
  const offset = C * (1 - (zero ? 1 : Math.min(1, Math.max(0, timer.fraction))));
  const live = announcement(timer); // string only changes on the cadence, so the live region stays quiet between ticks

  return (
    <div className={`qh-ring${zero ? ' is-zero' : ''}`}>
      <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
        <circle cx="100" cy="100" r={R} className="qh-ring__track" />
        <circle
          cx="100"
          cy="100"
          r={R}
          className="qh-ring__arc"
          strokeDasharray={C}
          strokeDashoffset={offset}
          transform="rotate(-90 100 100)"
        />
      </svg>
      <div className="qh-ring__label" role="timer" aria-live="off">
        {zero ? (
          <>
            <strong className="qh-ring__zero">Any second now</strong>
            <span>we&apos;re dialling</span>
          </>
        ) : (
          <>
            <strong className="qh-ring__time">{formatMmSs(timer.remainingSec)}</strong>
            <span>until we call you</span>
          </>
        )}
      </div>
      <p className="qh-sr" role="status" aria-live="polite">
        {live}
      </p>
    </div>
  );
}
