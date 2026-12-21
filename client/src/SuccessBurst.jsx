const COLORS = ['var(--a1)', 'var(--a2)', '#f6c76a', '#14161b', '#ffffff'];

export default function SuccessBurst() {
  return (
    <span className="burst" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <circle className="bc" cx="12" cy="12" r="10" />
        <path className="bt" d="M7 12.5l3.2 3.2L17 9" />
      </svg>
      {Array.from({ length: 14 }).map((_, i) => (
        <i key={i} style={{ '--a': (i / 14) * 360 + 'deg', '--c': COLORS[i % 5], '--d': 26 + (i % 3) * 10 + 'px' }} />
      ))}
    </span>
  );
}