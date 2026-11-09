import type { PollHealth, QueueUiState } from '@/lib/callback-contract';
import { site } from '@/lib/config';
import { CallNowButton } from './CallNowButton';
import { CountdownRing } from './CountdownRing';
import { CheckIcon } from './icons';
import { PositionLine } from './PositionLine';
import type { TimerView } from './types';
import { WhatHappensNext } from './WhatHappensNext';

type Queued = Extract<QueueUiState, { kind: 'queued' }>;

type Props =
  | { variant: 'queued'; state: Queued; timer: TimerView; pollHealth: PollHealth; masked: string | null; onCallNow(): void; onCancel(): void }
  | { variant: 'email_only'; masked: string | null; onCallNow(): void };

/** "You're in the queue" (paged / dev) or the honest email-only variant (no ring, no position, no time promise). */
export function QueueScreen(p: Props) {
  const who = site.dispatcher.name ? `${site.dispatcher.name} from dispatch` : 'A dispatcher';

  if (p.variant === 'email_only') {
    return (
      <>
        <div className="qh-body qh-center">
          <span className="qh-badge qh-badge--ok" aria-hidden="true">
            <CheckIcon size={30} />
          </span>
          <h2 id="qh-title" className="qh-title" tabIndex={-1}>
            Request sent
          </h2>
          <p className="qh-sub">We&apos;ve sent your details to dispatch. For the fastest help, call now.</p>
          <WhatHappensNext deadline={null} />
        </div>
        <div className="qh-foot">
          <CallNowButton variant="primary" onCallNow={p.onCallNow} />
        </div>
      </>
    );
  }

  const { state, timer, pollHealth, masked } = p;
  const escalated = timer.phase === 'escalated';
  const showRing = timer.phase === 'counting' || timer.phase === 'zero';
  // Position only makes sense while we are actually in a queue and not yet at the zero / escalated states.
  const showPosition = !escalated && timer.phase !== 'zero';

  return (
    <>
      <div className="qh-body qh-center">
        {escalated ? (
          <>
            <span className="qh-badge qh-badge--bad" aria-hidden="true">
              !
            </span>
            <h2 id="qh-title" className="qh-title qh-title--bad" tabIndex={-1} role="alert">
              Sorry, this is taking longer — call us now
            </h2>
          </>
        ) : (
          <>
            {!showRing && (
              <span className="qh-badge qh-badge--ok" aria-hidden="true">
                <CheckIcon size={30} />
              </span>
            )}
            <h2 id="qh-title" className="qh-title" tabIndex={-1}>
              You&apos;re in the queue
            </h2>
            {showPosition && <PositionLine position={state.queue ? state.queue.position : null} health={pollHealth} />}
            {showRing && <CountdownRing timer={timer} />}
            <p className="qh-sub">
              {masked ? `${who} will ring ${masked}.` : `${who} will ring you.`}
            </p>
          </>
        )}
        {!escalated && <WhatHappensNext deadline={state.deadline} />}
        <button type="button" className="qh-text-link qh-cancel" onClick={p.onCancel}>
          Cancel my request
        </button>
      </div>
      <div className="qh-foot">
        <CallNowButton
          variant={timer.phase === 'counting' || timer.phase === 'none' ? 'outline' : 'primary'}
          label={timer.phase === 'counting' || timer.phase === 'none' ? "Can't wait? Call us now" : 'Call us now'}
          onCallNow={p.onCallNow}
        />
      </div>
    </>
  );
}
