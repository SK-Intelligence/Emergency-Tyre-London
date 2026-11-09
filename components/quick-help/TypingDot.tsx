/** Three-dot typing bubble. Dots stop pulsing under prefers-reduced-motion (global rule). */
export function TypingDot() {
  return (
    <div className="qh-bubble qh-bubble--bot qh-typing" role="status" aria-label="Dispatch is typing">
      <span />
      <span />
      <span />
    </div>
  );
}
