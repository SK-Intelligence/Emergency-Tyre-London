// The one-tap "find me" button: chat, call-back form and Send location page. It has to read as an action the phone does
// for you, not as a heading for the text box below it.
import { LocateIcon } from './icons';

export type LocateState = 'idle' | 'locating' | 'retry';

const TEXT: Record<LocateState, readonly [title: string, hint: string]> = {
  idle: ['Find me automatically', 'Tap here, then tap Allow. Your phone fills in where you are.'],
  locating: ['Finding you…', 'Tap Allow when your phone asks.'],
  retry: ['Try again', 'Tap here to find me automatically.'],
};

export function LocateButton({ state, onClick }: { state: LocateState; onClick(): void }) {
  const [title, hint] = TEXT[state];
  return (
    <>
      <button type="button" data-locate="" className="qh-btn qh-btn--primary qh-locate" onClick={onClick} disabled={state === 'locating'}>
        <span className="qh-locate__icon">
          <LocateIcon size={26} />
        </span>
        <span className="qh-locate__text">
          <span className="qh-locate__title">{title}</span> <span className="qh-locate__hint">{hint}</span>
        </span>
      </button>
      {/* The button is disabled while it searches, so its new text may not be read out. */}
      <span role="status" className="sr-only">
        {state === 'locating' ? `${title} ${hint}` : ''}
      </span>
    </>
  );
}
