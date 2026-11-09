import { CallNowButton } from './CallNowButton';

export function SendingState({ slow }: { slow: boolean }) {
  return (
    <>
      <div className="qh-body qh-center">
        <span className="qh-spinner" aria-hidden="true" />
        <h2 id="qh-title" className="qh-title" role="status" aria-live="polite">
          {slow ? 'Still trying…' : 'Sending your request…'}
        </h2>
        <p className="qh-sub">{slow ? 'Slow signal. If you can’t wait, call us now.' : 'Keep this screen open.'}</p>
      </div>
      <div className="qh-foot">
        <CallNowButton variant="outline" label="Can't wait? Call us now" />
      </div>
    </>
  );
}
