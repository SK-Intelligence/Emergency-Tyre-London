/** Brand mark: a tyre drawn as a clock face (24/7). Static SVG, no client JS. */
const TREADS = Array.from({ length: 24 }, (_, i) => i * 15);
const TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

export function ClockTyreMark({ className = '', size = 40 }: { className?: string; size?: number }) {
  return (
    <svg viewBox="0 0 600 600" width={size} height={size} aria-hidden="true" focusable="false" className={className}>
      <circle cx="300" cy="300" r="230" fill="none" stroke="#111" strokeWidth="100" />
      {TREADS.map((a) => (
        <rect key={a} x="279" y="9" width="42" height="34" rx="7" fill="#111" transform={`rotate(${a} 300 300)`} />
      ))}
      <circle cx="300" cy="300" r="180" fill="#fff" />
      {TICKS.map((a) => (
        <rect key={a} x="296" y="130" width="8" height={a % 90 === 0 ? 34 : 18} fill="#111" transform={`rotate(${a} 300 300)`} />
      ))}
      <line x1="300" y1="300" x2="300" y2="170" stroke="#C8102E" strokeWidth="26" strokeLinecap="round" />
      <line x1="300" y1="300" x2="390" y2="350" stroke="#111" strokeWidth="26" strokeLinecap="round" />
      <circle cx="300" cy="300" r="26" fill="#C8102E" />
    </svg>
  );
}
