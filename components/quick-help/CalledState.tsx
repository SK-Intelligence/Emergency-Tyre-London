import { CallNowButton } from './CallNowButton';
import { CheckIcon, PhoneIcon } from './icons';

export function CalledState({ masked, onCallNow }: { masked: string | null; onCallNow(): void }) {
  return (
    <>
      <div className="qh-body qh-center">
        <span className="qh-badge qh-badge--ok qh-pulse" aria-hidden="true">
          <PhoneIcon size={34} />
        </span>
        <h2 id="qh-title" className="qh-title" tabIndex={-1} role="status" aria-live="polite">
          Dispatch is calling you now
        </h2>
        <p className="qh-sub">{masked ? `Pick up, we're ringing ${masked}.` : 'Pick up, we are ringing you.'}</p>
      </div>
      <div className="qh-foot">
        <CallNowButton variant="outline" label="Missed it? Call us" onCallNow={onCallNow} />
      </div>
    </>
  );
}

export function ClosedState({ onNewRequest }: { onNewRequest(): void }) {
  return (
    <>
      <div className="qh-body qh-center">
        <span className="qh-badge qh-badge--muted" aria-hidden="true">
          <CheckIcon size={30} />
        </span>
        <h2 id="qh-title" className="qh-title" tabIndex={-1} role="status" aria-live="polite">
          This request has closed — call us now
        </h2>
      </div>
      <div className="qh-foot">
        <CallNowButton variant="primary" />
        <button type="button" className="qh-btn qh-btn--ghost" onClick={onNewRequest}>
          Start a new request
        </button>
      </div>
    </>
  );
}
