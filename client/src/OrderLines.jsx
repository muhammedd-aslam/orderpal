import { Icon } from './Icons';

export default function OrderLines({ lines, images }) {
  return (
    <ul className="lines">
      {lines.map((l, i) => (
        <li key={i}>
          <span className="mini">{images[l.item] ? <img src={images[l.item]} alt="" /> : <Icon name="items" size={14} />}</span>
          <span>{l.quantity} × {l.name}</span>
        </li>
      ))}
    </ul>
  );
}