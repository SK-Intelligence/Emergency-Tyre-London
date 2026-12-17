'use client';
// Wires the logic hooks to lane-b-ui's presentational QuickHelpSheet.
import { useEffect, useMemo, useState } from 'react';
import type { QueueUiState } from '@/lib/callback-contract';
import { QuickHelpSheet } from './QuickHelpSheet';
import { selfRemove } from './queueSelf';
import { tyreSizeFields } from '@/lib/tyre-size';
import type { ChatSubmission, Problem } from './types';
import { useCallbackSubmit, type SubmitInput } from './useCallbackSubmit';
import { useQueuePoll } from './useQueuePoll';
import { useQueueTimer } from './useQueueTimer';

export type QuickHelpControllerProps = {
  open: boolean;
  onClose: () => void;
  source: string;
};

const PROBLEM_MAP: Record<Problem, SubmitInput['problem']> = {
  blowout: 'blowout',
  flat: 'puncture',
  damaged: 'damaged_wheel',
  unsure: 'not_sure',
};

const SENDING_SLOW_MS = 5000;

export default function QuickHelpController({ open, onClose, source }: QuickHelpControllerProps) {
  const sub = useCallbackSubmit(source);
  const { ui, session } = sub;

  const queued = ui.kind === 'queued';
  const pollsQueue = queued && session?.queue != null;
  const restored = pollsQueue && session?.queue?.position === 0;
  const poll = useQueuePoll({
    requestId: session?.requestId ?? null,
    enabled: pollsQueue,
    deadline: session?.deadline ?? null,
    offset: sub.offset,
    initialPosition: session?.queue?.position || null,
    immediate: restored,
    onTerminal: sub.applyStatus,
  });
  const offset = poll.offset ?? sub.offset;

  const timer = useQueueTimer(session?.deadline ?? null, session?.startedAt ?? 0, offset, queued);

  // "Still trying…" after 5 s in sending
  const [slow, setSlow] = useState(false);
  const sendingAt = ui.kind === 'sending' ? ui.startedAt : null;
  useEffect(() => {
    setSlow(false);
    if (sendingAt === null) return;
    const t = setTimeout(() => setSlow(true), SENDING_SLOW_MS);
    return () => clearTimeout(t);
  }, [sendingAt]);

  // Merge the live position into the queued screen (client only ever shows a lower number).
  const state: QueueUiState = useMemo(() => {
    if (ui.kind !== 'queued' || !ui.queue) return ui;
    const p = poll.answered ? poll.position : ui.queue.position;
    return { ...ui, queue: p !== null && p > 0 ? { position: p } : null };
  }, [ui, poll.position, poll.answered]);

  const retryInSec = ui.kind === 'failure' ? (ui.retryAfterSec ?? 0) : 0;

  const onSubmit = (s: ChatSubmission) =>
    sub.submit({
      phone: s.phoneE164,
      safe: true,
      problem: PROBLEM_MAP[s.problem],
      location:
        s.location === null
          ? { kind: 'text', text: 'Location not shared' }
          : s.location.kind === 'geo'
            ? s.location
            : { kind: 'text', text: s.location.text },
      // Only present when the customer typed one: an untouched field sends today's payload.
      ...tyreSizeFields(s.tyreSize),
    });

  const onCallNow = () => {
    if (session?.requestId && session.queue) selfRemove(session.requestId, 'called_us');
  };

  const onCancel = () => {
    if (session?.requestId && session.queue) {
      selfRemove(session.requestId, 'cancel');
      sub.applyStatus('cancelled');
    } else {
      sub.reset();
    }
  };

  return (
    <QuickHelpSheet
      open={open}
      onClose={onClose}
      state={state}
      timer={{ phase: timer.phase, remainingSec: timer.remainingSec, fraction: timer.fraction }}
      pollHealth={poll.health}
      masked={session?.masked ?? null}
      sendingSlow={slow}
      retryInSec={retryInSec}
      onSubmit={onSubmit}
      onRetry={sub.retry}
      onCallNow={onCallNow}
      onCancel={onCancel}
      onNewRequest={sub.reset}
    />
  );
}
