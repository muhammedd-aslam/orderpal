export default function EmptyState({ title, sub }) {
  return (
    <div className="empty">
      <svg className="ebox" viewBox="0 0 120 100" aria-hidden="true">
        <ellipse cx="60" cy="92" rx="34" ry="6" fill="rgba(20,22,27,.12)" />
        <path d="M24 44 60 30l36 14v34L60 92 24 78Z" fill="var(--a2)" />
        <path d="M60 58V92L24 78V44Z" fill="var(--a1)" />
        <path d="M60 58 24 44 60 30l36 14Z" fill="var(--a3)" opacity=".55" />
        <path className="flap" d="M24 44 60 58V36L24 22Z" fill="var(--a1)" opacity=".9" />
        <path className="flap r" d="M60 58 96 44V22L60 36Z" fill="var(--a2)" opacity=".9" />
      </svg>
      <strong>{title}</strong>
      {sub && <span className="muted">{sub}</span>}
    </div>
  );
}