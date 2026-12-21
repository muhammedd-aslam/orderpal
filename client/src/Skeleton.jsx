export default function Skeleton({ n = 3 }) {
  return (
    <ul className="list late">
      {Array.from({ length: n }).map((_, i) => (
        <li key={i} className="card sk"><i /><i /><i /><i /></li>
      ))}
    </ul>
  );
}