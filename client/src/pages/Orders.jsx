import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../Icons';

const money = (n) => 'Rs. ' + n.toLocaleString('en-US');
const localDate = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const TABS = [
  ['today', 'Today'],
  ['upcoming', 'Upcoming'],
  ['unpaid', 'Unpaid'],
  ['review', 'Review'],
  ['all', 'All'],
];
const QUERY = {
  today: () => `?date=${localDate(new Date())}`,
  upcoming: () => '?upcoming=true',
  unpaid: () => '?payment=unpaid',
  review: () => '?flagged=true',
  all: () => '',
};
const NEXT = { new: 'ready', confirmed: 'ready', ready: 'delivered' };
const HOW = { pickup: 'Pickup', pickme_flash: 'PickMe Flash', uber_parcel: 'Uber Parcel' };
const STATUS_ORDER = ['new', 'ready', 'delivered', 'cancelled'];
const STATUS_LABEL = { new: 'New', ready: 'Ready', delivered: 'Delivered', cancelled: 'Cancelled' };
const isDone = (o) => o.status === 'delivered' && o.paymentStatus === 'paid';

const dateLabel = (iso) => {
  const d = iso.slice(0, 10);
  if (d === localDate(new Date())) return 'Today';
  if (d === localDate(new Date(Date.now() + 864e5))) return 'Tomorrow';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};

export default function Orders() {
  const [tab, setTab] = useState('today');
  const [group, setGroup] = useState('date');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [menu, setMenu] = useState(null);

  useEffect(() => {
    let live = true;
    api('/orders' + QUERY[tab]())
      .then((list) => live && setOrders(list))
      .catch((e) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [tab]);

  const pick = (key) => {
    if (key === tab) return;
    setTab(key);
    setLoading(true);
    setError('');
    setMenu(null);
  };

  const update = async (id, changes) => {
    setError('');
    try {
      const o = await api(`/orders/${id}`, { method: 'PUT', body: changes });
      setOrders((prev) => prev.map((x) => (x._id === id ? o : x)));
    } catch (err) {
      setError(err.message);
    }
  };

  const cancel = (id) => {
    setMenu(null);
    if (confirm('Cancel this order?')) update(id, { status: 'cancelled', flagged: false });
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
      (tab === 'all' || o.status !== 'cancelled') &&
      (tab !== 'unpaid' || o.paymentStatus === 'unpaid') &&
      (tab !== 'review' || o.flagged)
  );
  const completed = tab === 'today' ? visible.filter(isDone) : [];
  const active = tab === 'today' ? visible.filter((o) => !isDone(o)) : visible;
  const owed = visible.filter((o) => o.paymentStatus === 'unpaid').reduce((s, o) => s + o.total, 0);

  const sorted = [...active].sort((a, b) =>
    group === 'date'
      ? a.pickupDate.localeCompare(b.pickupDate)
      : STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || a.pickupDate.localeCompare(b.pickupDate)
  );
  const groups = [];
  sorted.forEach((o) => {
    const key = group === 'date' ? o.pickupDate.slice(0, 10) : o.status;
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) {
      g = { key, label: group === 'date' ? dateLabel(o.pickupDate) : STATUS_LABEL[o.status] || o.status, items: [] };
      groups.push(g);
    }
    g.items.push(o);
  });

  const renderCard = (o, faded) => {
    const canCancel = o.status !== 'delivered' && o.status !== 'cancelled';
    const canMsg = o.status === 'ready';
    const open = o.status !== 'cancelled';
    return (
      <li key={o._id} className={'card' + (faded ? ' faded' : '')}>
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
        {o.flagged && <div className="notice warn alert"><Icon name="alert" size={18} /> {o.flagReason}</div>}

        {o.flagged ? (
          <div className="row">
            <button onClick={() => update(o._id, { flagged: false })}>Accept</button>
            <button className="ghost danger" onClick={() => cancel(o._id)}>Cancel</button>
          </div>
        ) : (
          open && (
            <>
              <div className="row">
                {NEXT[o.status] && <button onClick={() => update(o._id, { status: NEXT[o.status] })}>Mark {NEXT[o.status]}</button>}
                {o.paymentStatus === 'unpaid' && <button className="ghost" onClick={() => update(o._id, { paymentStatus: 'paid' })}>Mark paid</button>}
              </div>
              <div className="row">
                {canMsg && <button className="ghost" onClick={() => send(o._id, 'ready')}>Send ready message</button>}
                {o.paymentStatus === 'unpaid' && <button className="ghost" onClick={() => send(o._id, 'payment')}>Payment reminder</button>}
                {canCancel && (
                  menu === o._id
                    ? <button className="ghost danger" onClick={() => cancel(o._id)}>Cancel order</button>
                    : <button className="ghost more" aria-label="More actions" onClick={() => setMenu(o._id)}>⋯</button>
                )}
              </div>
            </>
          )
        )}
      </li>
    );
  };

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

      <div className="seg">
        <button className={group === 'date' ? 'on' : ''} onClick={() => setGroup('date')}>By date</button>
        <button className={group === 'status' ? 'on' : ''} onClick={() => setGroup('status')}>By status</button>
      </div>

      {tab === 'unpaid' && visible.length > 0 && <p className="muted">Total owed: {money(owed)}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {loading && <p className="muted center">Loading...</p>}
      {!loading && visible.length === 0 && <p className="muted">Nothing here.</p>}
      {!loading && active.length === 0 && completed.length > 0 && <p className="notice ok">All done for today.</p>}

      {groups.map((g) => (
        <section key={g.key}>
          <h3 className="grp">{g.label} <span className="count">{g.items.length}</span></h3>
          <ul className="list">{g.items.map((o) => renderCard(o, false))}</ul>
        </section>
      ))}

      {completed.length > 0 && (
        <details className="done">
          <summary>Completed ({completed.length})</summary>
          <ul className="list">{completed.map((o) => renderCard(o, true))}</ul>
        </details>
      )}
    </main>
  );
}