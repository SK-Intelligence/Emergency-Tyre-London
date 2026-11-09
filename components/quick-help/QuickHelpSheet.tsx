'use client';
// The overlay. Native <dialog>: full-height (100dvh) with a pinned footer on phones, centred card on >= 768 px.
import { useEffect, useRef } from 'react';
import { CalledState, ClosedState } from './CalledState';
import { ChatFlow } from './ChatFlow';
import { FailureState } from './FailureState';
import { CloseIcon } from './icons';
import { QueueScreen } from './QueueScreen';
import { SendingState } from './SendingState';
import type { QuickHelpSheetProps } from './types';
import './quick-help.css';

export function QuickHelpSheet(p: QuickHelpSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const { open, onClose, state } = p;

  // Sync the `open` prop with the native dialog.
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // showModal focuses the first focusable (the close button); prefer the first footer control.
      d.querySelector<HTMLElement>('.qh-foot button, .qh-foot a[href], .qh-foot input')?.focus({ preventScroll: true });
    }
    else if (!open && d.open) d.close();
  }, [open]);

  // iOS keeps the layout viewport under the keyboard: lift the footer by the covered height (plan 2a formula).
  useEffect(() => {
    const d = ref.current;
    const vv = window.visualViewport;
    if (!open || !d || !vv) return;
    const update = () =>
      d.style.setProperty('--kb-offset', `${Math.max(0, window.innerHeight - (vv.height + vv.offsetTop))}px`);
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
      d.style.removeProperty('--kb-offset');
    };
  }, [open]);

  // Move focus to the new screen's heading whenever the screen changes (chat manages its own focus).
  const kind = state.kind;
  useEffect(() => {
    if (!open || kind === 'idle') return;
    ref.current?.querySelector<HTMLElement>('#qh-title')?.focus({ preventScroll: true });
  }, [kind, open]);

  const chat = kind === 'idle';

  return (
    <dialog
      ref={ref}
      className="qh"
      aria-labelledby="qh-title"
      onClose={() => open && onClose()}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="qh-shell">
        {!chat && (
          <div className="qh-topbar">
            <button type="button" className="qh-icon-btn" onClick={onClose} aria-label="Close">
              <CloseIcon />
            </button>
          </div>
        )}
        {state.kind === 'idle' && <ChatFlow onClose={onClose} onSubmit={p.onSubmit} onCallNow={p.onCallNow} />}
        {state.kind === 'sending' && <SendingState slow={p.sendingSlow} />}
        {state.kind === 'queued' && (
          <QueueScreen
            variant="queued"
            state={state}
            timer={p.timer}
            pollHealth={p.pollHealth}
            masked={p.masked}
            onCallNow={p.onCallNow}
            onCancel={p.onCancel}
          />
        )}
        {state.kind === 'email_only' && <QueueScreen variant="email_only" masked={p.masked} onCallNow={p.onCallNow} />}
        {state.kind === 'called' && <CalledState masked={p.masked} onCallNow={p.onCallNow} />}
        {state.kind === 'closed' && <ClosedState onNewRequest={p.onNewRequest} />}
        {state.kind === 'failure' && (
          <FailureState reason={state.reason} retryInSec={p.retryInSec} onRetry={p.onRetry} onCallNow={p.onCallNow} />
        )}
      </div>
    </dialog>
  );
}

export default QuickHelpSheet;
