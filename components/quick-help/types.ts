// Props contract between the presentational quick-help UI (lane-b-ui) and the hooks (lane-b-logic).
import type { PollHealth, QueueUiState, TimerPhase } from '@/lib/callback-contract';

export type Problem = 'blowout' | 'flat' | 'damaged' | 'unsure';

export type ChatLocation =
  | { kind: 'geo'; lat: number; lng: number; accuracy?: number; /** The customer moved the pin. */ adjusted?: boolean }
  | { kind: 'manual'; text: string };

/** Emitted when the customer taps "Call me". `safe` is implied true (the unsafe branch never submits). */
export type ChatSubmission = {
  location: ChatLocation | null;
  problem: Problem;
  /** Validated by lib/phone.validateUkMobile, e.g. "+447123456412". */
  phoneE164: string;
  /** maskPhone(phoneE164), e.g. "07•••412". */
  phoneDisplayMasked: string;
  /** Optional tyre size exactly as typed (lib/tyre-size.ts sorts it into tyreSize / tyreSizeRaw). */
  tyreSize?: string;
};

export type TimerView = {
  phase: TimerPhase;
  /** Whole seconds to the deadline (0 once passed). */
  remainingSec: number;
  /** ringFraction(): 1 = full ring, 0 = empty. Only meaningful while phase === 'counting'. */
  fraction: number;
};

export type QuickHelpSheetProps = {
  open: boolean;
  onClose(): void;
  state: QueueUiState;
  timer: TimerView;
  pollHealth: PollHealth;
  /** "07•••412" or null. */
  masked: string | null;
  /** True after 5 s in 'sending' ("Still trying…"). */
  sendingSlow: boolean;
  /** Seconds until Retry is allowed (429 Retry-After). 0 = allowed now. */
  retryInSec: number;
  onSubmit(s: ChatSubmission): void;
  onRetry(): void;
  /** Fired on every Call now tap in queued / email_only / called states. The tel: navigation is done by the <a>. */
  onCallNow(): void;
  /** "Cancel my request" link. */
  onCancel(): void;
  /** closed / called -> back to the chat. */
  onNewRequest(): void;
};
