// The one-tap "find me" button: chat, call-back form and Send location page. It has to read as an action the phone does
// for you, not as a heading for the text box below it.
import { LocateIcon } from './icons';

export type LocateState = 'idle' | 'locating' | 'retry';

const TEXT: Record<LocateState, readonly [title: string, hint: string]> = {
  idle: ['Use my current location', 'Finds you automatically. No typing.'],
  locating: ['Finding you…', 'Tap Allow if your phone asks.'],
  retry: ['Try again', 'Finds you automatically. No typing.'],
};

export function LocateButton({ state, onClick }: { state: LocateState; onClick(): void }) {
  const [title, hint] = TEXT[state];
  return (
    <button type="button" data-locate="" className="qh-btn qh-btn--primary qh-locate" onClick={onClick} disabled={state === 'locating'}>
      <span className="qh-locate__icon">
        <LocateIcon size={26} />
      </span>
      <span className="qh-locate__text">
        <span className="qh-locate__title">{title}</span> <span className="qh-locate__hint">{hint}</span>
      </span>
    </button>
  );
}
