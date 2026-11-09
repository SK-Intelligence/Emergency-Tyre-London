import type { QueueUiState } from '@/lib/callback-contract';
import { CallNowButton } from './CallNowButton';

type Failure = Extract<QueueUiState, { kind: 'failure' }>;

const COPY: Record<Failure['reason'], { h: string; p: string }> = {
  network: { h: "We couldn't send it — call us now", p: 'Your signal may have dropped. Call us, or try again.' },
  server: { h: "We couldn't send it — call us now", p: 'Something went wrong on our side. Call us, or try again.' },
  rate_limited: { h: "We couldn't send it — call us now", p: 'Too many requests from this phone just now.' },
  maybe_not_received: { h: 'We may not have received it', p: 'Call us to be sure, or try sending again. It is safe to retry.' },
};

export function FailureState({
  reason,
  retryInSec,
  onRetry,
  onCallNow,
}: {
  reason: Failure['reason'];
  retryInSec: number;
  onRetry(): void;
  onCallNow(): void;
}) {
  const c = COPY[reason];
  const waiting = reason === 'rate_limited' && retryInSec > 0;
  return (
    <>
      <div className="qh-body qh-center">
        <span className="qh-badge qh-badge--bad" aria-hidden="true">
          !
        </span>
        <h2 id="qh-title" className="qh-title qh-title--bad" tabIndex={-1} role="alert">
          {c.h}
        </h2>
        <p className="qh-sub">{c.p}</p>
        {waiting && (
          <p className="qh-note qh-note--center" role="status">
            You can try again in {retryInSec} s
          </p>
        )}
      </div>
      <div className="qh-foot">
        <CallNowButton variant="primary" onCallNow={onCallNow} />
        {!waiting && (
          <button type="button" className="qh-btn qh-btn--outline" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    </>
  );
}
