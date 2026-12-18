import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

const money = (n) => 'Rs. ' + n.toLocaleString('en-US');
const localDate = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const tomorrow = () => localDate(new Date(Date.now() + 86400000));
const FULFILMENT = [
  ['pickup', 'Pickup'],
  ['pickme_flash', 'PickMe Flash'],
  ['uber_parcel', 'Uber Parcel'],
];
const blank = { customerName: '', phone: '', pickupDate: tomorrow(), fulfilment: 'pickup', address: '', notes: '' };

export default function NewOrder() {
  const [items, setItems] = useState([]);
  const [qty, setQty] = useState({});
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(null);

  useEffect(() => {
    api('/items')
      .then((list) => setItems(list.filter((i) => i.available)))
      .catch((e) => setError(e.message));
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const change = (id, d) => setQty({ ...qty, [id]: Math.max(0, (qty[id] || 0) + d) });
  const total = items.reduce((s, i) => s + i.price * (qty[i._id] || 0), 0);
  const lines = items.filter((i) => qty[i._id] > 0).map((i) => ({ item: i._id, quantity: qty[i._id] }));
  const delivery = form.fulfilment !== 'pickup';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaved(null);
    if (lines.length === 0) return setError('Add at least one item');
    setBusy(true);
    try {
      const body = { ...form, lines };
      if (!delivery) delete body.address;
      if (!body.notes) delete body.notes;
      setSaved(await api('/orders', { method: 'POST', body }));
      setQty({});
      setForm({ ...form, customerName: '', phone: '', address: '', notes: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page">
      <Link to="/" className="back">← Back</Link>
      <h1>New order</h1>

      {saved && (
        <div className={saved.flagged ? 'notice warn' : 'notice ok'} role="status">
          Order saved: {money(saved.total)}
          {saved.flagged && <div>⚠ Needs review: {saved.flagReason}</div>}
        </div>
      )}

      <form onSubmit={submit}>
        <input placeholder="Customer name" value={form.customerName} onChange={set('customerName')} required />
        <input type="tel" placeholder="Phone (e.g. 0771234567)" value={form.phone} onChange={set('phone')} required />

        <ul className="list">
          {items.length === 0 && (
            <li className="muted">No available items. <Link to="/items">Add some first.</Link></li>
          )}
          {items.map((i) => (
            <li key={i._id} className="card qty-row">
              <div>
                <strong>{i.name}</strong>
                <div className="muted">{money(i.price)}</div>
              </div>
              <div className="qty">
                <button type="button" className="ghost" onClick={() => change(i._id, -1)} aria-label={`Less ${i.name}`}>−</button>
                <span>{qty[i._id] || 0}</span>
                <button type="button" className="ghost" onClick={() => change(i._id, 1)} aria-label={`More ${i.name}`}>+</button>
              </div>
            </li>
          ))}
        </ul>

        <label>Pickup / delivery date
          <input type="date" value={form.pickupDate} onChange={set('pickupDate')} required />
        </label>
        <label>How will they get it?
          <select value={form.fulfilment} onChange={set('fulfilment')}>
            {FULFILMENT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        {delivery && (
          <input placeholder="Delivery address" value={form.address} onChange={set('address')} required />
        )}
        <input placeholder="Notes (optional)" value={form.notes} onChange={set('notes')} />

        <div className="total">Total: {money(total)}</div>
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Saving...' : 'Save order'}</button>
      </form>
    </main>
  );
}