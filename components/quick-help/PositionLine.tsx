import type { PollHealth } from '@/lib/callback-contract';
import { ordinal } from '@/lib/ordinal';

type Props = {
  /** null => no shared queue produced a number. */
  position: number | null;
  health: PollHealth;
};

/** Exact copy rules (plan Lane B). Never shows a number the server didn't give us, never shows a stale one. */
export function PositionLine({ position, health }: Props) {
  if (health === 'unavailable') {
    return (
      <p className="qh-position qh-position--stale" role="status" aria-live="polite">
        Live position unavailable — call us if urgent
      </p>
    );
  }
  let line: React.ReactNode;
  if (position === null) line = 'Next available dispatcher';
  else if (position === 1) line = "You're next in line for a callback";
  else
    line = (
      <>
        You&apos;re <span className="qh-position__n">{ordinal(position)}</span> in line for a callback
      </>
    );
  return (
    <div role="status" aria-live="polite">
      <p className="qh-position">{line}</p>
      {health === 'reconnecting' && <p className="qh-note qh-note--center">Reconnecting…</p>}
    </div>
  );
}
