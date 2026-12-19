import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

const money = (n) => 'Rs. ' + n.toLocaleString('en-US');
const localDate = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const TABS = [
  ['today', 'Today'],
  ['upcoming', 'Upcoming'],
  ['unpaid', 'Unpaid'],
  ['review', 'Review'],
];
const QUERY = {
  today: () => `?date=${localDate(new Date())}`,
  upcoming: () => '?upcoming=true',
  unpaid: () => '?payment=unpaid',
  review: () => '?flagged=true',
};
const NEXT = { new: 'confirmed', confirmed: 'ready', ready: 'delivered' };
const HOW = { pickup: 'Pickup', pickme_flash: 'PickMe Flash', uber_parcel: 'Uber Parcel' };

export default function Orders() {
  const [tab, setTab] = useState('today');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    api('/orders' + QUERY[tab]())
      .then((list) => live && setOrders(list))
      .catch((e) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [tab]);

  const pick = (key) => {
    setTab(key);
    setLoading(true);
    setError('');
  };

  const update = async (id, changes) => {
    setError('');
    try {
      const o = await api(`/orders/${id}`, { method: 'PUT', body: changes });
      setOrders(orders.map((x) => (x._id === id ? o : x)));
    } catch (err) {
      setError(err.message);
    }
  };

  const send = async (id, type) => {
    const w = window.open('', '_blank');
    try {
      const m = await api(`/orders/${id}/message?type=${type}`);
      w.location.href = m.link;
    } catch (err) {
      w.close();
      setError(err.message);
    }
  };

  const visible = orders.filter(
    (o) =>
      o.status !== 'cancelled' &&
      (tab !== 'unpaid' || o.paymentStatus === 'unpaid') &&
      (tab !== 'review' || o.flagged)
  );
  const owed = visible.filter((o) => o.paymentStatus === 'unpaid').reduce((s, o) => s + o.total, 0);

  return (
    <main className="page">
      <Link to="/" className="back">← Back</Link>
      <h1>Orders</h1>

      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={tab === key ? 'tab active' : 'tab'} onClick={() => pick(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'unpaid' && visible.length > 0 && <p className="muted">Total owed: {money(owed)}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {loading && <p className="muted">Loading...</p>}
      {!loading && visible.length === 0 && <p className="muted">Nothing here.</p>}

      <ul className="list">
        {visible.map((o) => (
          <li key={o._id} className="card">
            <div className="row between">
              <strong>{o.customerName}</strong>
              <span className="muted">{o.pickupDate.slice(0, 10)}</span>
            </div>
            <div className="muted">{o.phone} · {HOW[o.fulfilment]}{o.address ? ` · ${o.address}` : ''}</div>
            <div>{o.lines.map((l) => `${l.quantity} × ${l.name}`).join(', ')}</div>
            {o.notes && <div className="muted">Note: {o.notes}</div>}
            <div className="row between">
              <strong>{money(o.total)}</strong>
              <span>
                <span className="badge">{o.status}</span>{' '}
                <span className={o.paymentStatus === 'paid' ? 'badge paid' : 'badge unpaid'}>{o.paymentStatus}</span>
              </span>
            </div>
            {o.flagged && <div className="notice warn">⚠ {o.flagReason}</div>}

            <div className="row">
              {o.flagged && <button onClick={() => update(o._id, { flagged: false })}>Accept</button>}
              {o.flagged && <button className="ghost danger" onClick={() => update(o._id, { status: 'cancelled' })}>Reject</button>}
              {NEXT[o.status] && <button onClick={() => update(o._id, { status: NEXT[o.status] })}>Mark {NEXT[o.status]}</button>}
              {o.paymentStatus === 'unpaid' && <button className="ghost" onClick={() => update(o._id, { paymentStatus: 'paid' })}>Mark paid</button>}
            </div>
            <div className="row">
              <button className="ghost" onClick={() => send(o._id, 'confirm')}>WhatsApp: confirm</button>
              <button className="ghost" onClick={() => send(o._id, 'ready')}>WhatsApp: ready</button>
              {o.paymentStatus === 'unpaid' && (
                <button className="ghost" onClick={() => send(o._id, 'payment')}>WhatsApp: remind</button>
              )}
              {!o.flagged && o.status !== 'delivered' && (
                <button className="ghost danger" onClick={() => confirm('Cancel this order?') && update(o._id, { status: 'cancelled' })}>Cancel</button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}