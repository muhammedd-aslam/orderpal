import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

const localDate = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export default function Windows() {
  const [list, setList] = useState([]);
  const [pickupDate, setPickupDate] = useState(localDate(new Date(Date.now() + 86400000)));
  const [closesAt, setClosesAt] = useState('');
  const [maxOrders, setMaxOrders] = useState('');
  const [error, setError] = useState('');

  const load = () => api('/windows').then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const body = { pickupDate, closesAt: new Date(closesAt).toISOString() };
      if (maxOrders) body.maxOrders = Number(maxOrders);
      await api('/windows', { method: 'PUT', body });
      setClosesAt('');
      setMaxOrders('');
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    if (!confirm('Remove this window?')) return;
    try {
      await api(`/windows/${id}`, { method: 'DELETE' });
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="page">
      <Link to="/" className="back">← Back</Link>
      <h1>Order windows</h1>
      <p className="muted">Set when orders close and how many you can take for a date. Late or extra orders are flagged for you to review.</p>

      <form onSubmit={save}>
        <label>Pickup / delivery date
          <input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} required />
        </label>
        <label>Orders close at
          <input type="datetime-local" value={closesAt} onChange={(e) => setClosesAt(e.target.value)} required />
        </label>
        <label>Maximum orders (optional)
          <input type="number" min="1" value={maxOrders} onChange={(e) => setMaxOrders(e.target.value)} />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button>Save window</button>
      </form>

      <ul className="list">
        {list.length === 0 && <li className="muted">No windows yet.</li>}
        {list.map((w) => (
          <li key={w._id} className="card">
            <div className="row between">
              <strong>{w.pickupDate.slice(0, 10)}</strong>
              <button className="ghost danger" onClick={() => remove(w._id)}>Remove</button>
            </div>
            <div className="muted">
              Closes {new Date(w.closesAt).toLocaleString()} · {w.maxOrders ? `Max ${w.maxOrders} orders` : 'No limit'}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}