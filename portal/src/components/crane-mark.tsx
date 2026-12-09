/** Znak żurawia z projektu GEP Poland */
export function CraneMark({ className }: { className?: string }) {
  return (
    <svg viewBox="200 100 560 600" className={className} aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="44" strokeLinecap="square">
        <path d="M300 620 V240 L720 240" />
        <path d="M300 240 L470 130" />
        <line x1="720" y1="240" x2="720" y2="330" />
      </g>
      <rect x="250" y="620" width="120" height="40" fill="currentColor" />
    </svg>
  );
}
