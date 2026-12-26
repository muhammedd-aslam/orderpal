import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from '../api';
import { Icon } from '../Icons';
import OrderLines from '../OrderLines';
import SendDialog from '../SendDialog';
import Skeleton from '../Skeleton';
import EmptyState from '../EmptyState';
import { cache } from '../cache';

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
const PREV = { ready: 'new', delivered: 'ready' };
const say = (c) => (c.status ? (c.status === 'cancelled' ? 'Order cancelled' : `Marked ${c.status}`) : c.paymentStatus ? `Marked ${c.paymentStatus}` : c.flagged === false ? 'Accepted' : 'Updated');

const dateLabel = (iso) => {
  const d = iso.slice(0, 10);
  if (d === localDate(new Date())) return 'Today';
  if (d === localDate(new Date(Date.now() + 864e5))) return 'Tomorrow';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
};

export default function Orders() {
  const [params] = useSearchParams();
  const focus = params.get('focus');
  const [tab, setTab] = useState(focus ? 'all' : 'today');
  const [group, setGroup] = useState('date');
  const [orders, setOrders] = useState(() => cache['o' + QUERY[tab]()] || []);
  const [loading, setLoading] = useState(() => !cache['o' + QUERY[tab]()]);
  const [error, setError] = useState('');
  const [menu, setMenu] = useState(null);
  const [images, setImages] = useState(cache.images || {});
  const [brand, setBrand] = useState(cache.brand || {});
  const [dlg, setDlg] = useState(null);
  const [openId, setOpenId] = useState(focus);
  const [pulse, setPulse] = useState(null);
  const scrolled = useRef(false);
  const [toast, setToast] = useState(null);
  const timer = useRef(null);

  useEffect(() => {
    api('/items').then((l) => { cache.images = Object.fromEntries(l.map((i) => [i._id, i.image])); setImages(cache.images); }).catch(() => {});
    api('/brand').then((b) => { cache.brand = b; setBrand(b); }).catch(() => {});
  }, []);

  useEffect(() => {
    let live = true;
    const key = 'o' + QUERY[tab]();
    api('/orders' + QUERY[tab]())
      .then((list) => { cache[key] = list; if (live) setOrders(list); })
      .catch((e) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [tab]);

  useEffect(() => {
    if (!focus || loading || scrolled.current) return;
    const el = document.getElementById('o-' + focus);
    if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); scrolled.current = true; }
  }, [focus, loading, orders]);

    const pick = (key) => {
    if (key === tab) return;
    const c = cache['o' + QUERY[key]()];
    setOrders(c || []);
    setLoading(!c);
    setTab(key);
    setError('');
    setMenu(null);
  };

    const update = async (id, changes, silent) => {
    setError('');
    const before = orders.find((x) => x._id === id);
    try {
      const o = await api(`/orders/${id}`, { method: 'PUT', body: changes });
      setOrders((prev) => prev.map((x) => (x._id === id ? o : x)));
      setPulse(id);
      setTimeout(() => setPulse(null), 700);
      if (!silent && before) {
        const prev = {};
        Object.keys(changes).forEach((k) => { prev[k] = before[k]; });
        clearTimeout(timer.current);
        setToast({ text: say(changes), undo: () => { setToast(null); update(id, prev, true); } });
        timer.current = setTimeout(() => setToast(null), 6000);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const cancel = (id) => {
    setMenu(null);
    if (confirm('Cancel this order?')) update(id, { status: 'cancelled', flagged: false });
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

  const primary = (o) => {
    if (o.flagged) return { label: 'Accept', run: () => update(o._id, { flagged: false }) };
    if (o.status === 'cancelled') return null;
    if (NEXT[o.status]) return { label: `Mark ${NEXT[o.status]}`, run: () => update(o._id, { status: NEXT[o.status] }) };
    if (o.paymentStatus === 'unpaid') return { label: 'Mark paid', run: () => update(o._id, { paymentStatus: 'paid' }) };
    return null;
  };

    const renderCard = (o, faded, idx) => {
    const p = primary(o);
    const isOpen = openId === o._id;
    const first = o.lines[0];
    const summary = first ? `${first.quantity} × ${first.name}` + (o.lines.length > 1 ? `  +${o.lines.length - 1} more` : '') : '';
    return (
      <motion.li
        key={o._id}
        layout="position"
        drag="x"
        dragDirectionLock
        dragSnapToOrigin
        dragElastic={0.3}
        dragConstraints={{ left: 0, right: 0 }}
        onDragEnd={(_, i) => {
          if (i.offset.x > 120 && p) { navigator.vibrate?.(12); p.run(); }
          else if (i.offset.x < -120) { navigator.vibrate?.(12); setMenu(o._id); }
        }}
        onTap={(e) => { if (e.target.closest?.('button, a')) return; setOpenId(isOpen ? null : o._id); }}
        id={'o-' + o._id}
        className={'card m' + (faded ? ' faded' : '') + (o._id === focus ? ' hl' : '') + (pulse === o._id ? ' pulse' : '')}
        initial={{ opacity: 0, y: 14, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 0.94, height: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0 }}
        transition={{ duration: 0.25, delay: Math.min(idx, 6) * 0.04 }}
      >
        <div className="row between">
          <strong>{o.customerName}</strong>
          <strong>{money(o.total)}</strong>
        </div>
        <div className="osum muted">{summary}</div>
        {o.flagged && <div className="notice warn alert"><Icon name="alert" size={18} /> {o.flagReason}</div>}
        <div className="row between ometa">
          <span>
            <span className="badge">{o.status}</span>{' '}
            <span className={o.paymentStatus === 'paid' ? 'badge paid' : 'badge unpaid'}>{o.paymentStatus}</span>
            {group === 'status' && <span className="muted"> · {dateLabel(o.pickupDate)}</span>}
          </span>
          {p && <button className="opill" onClick={p.run}>{p.label}</button>}
        </div>

        <AnimatePresence initial={false}>
          {isOpen && (
            <motion.div
              className="odetails"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className="muted">{o.phone} · {HOW[o.fulfilment]}{o.address ? ` · ${o.address}` : ''} · {dateLabel(o.pickupDate)}</div>
              <OrderLines lines={o.lines} images={images} />
              {o.notes && <div className="note">{o.notes}</div>}
              <div className="acts"><button className="ghost" onClick={() => setMenu(o._id)}>More actions</button></div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.li>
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
      {visible.length > 0 && <p className="muted hint">Tap an order for details. Swipe right for the next step, left for more.</p>}

      {tab === 'unpaid' && visible.length > 0 && <p className="muted">Total owed: {money(owed)}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {loading && <Skeleton n={3} />}
      {!loading && visible.length === 0 && <EmptyState title="Nothing here" sub="Orders will show up here." />}
      {!loading && active.length === 0 && completed.length > 0 && <p className="notice ok">All done for today.</p>}

      <div key={tab + group}>
        {groups.map((g) => (
          <section key={g.key}>
            <h3 className="grp">{g.label} <span className="count">{g.items.length}</span></h3>
            <ul className="list">
              <AnimatePresence>{g.items.map((o, i) => renderCard(o, false, i))}</AnimatePresence>
            </ul>
          </section>
        ))}

        {completed.length > 0 && (
          <details className="done">
            <summary>Completed ({completed.length})</summary>
            <ul className="list">{completed.map((o, i) => renderCard(o, true, i))}</ul>
          </details>
        )}
      </div>

      {menu && (() => {
        const so = orders.find((o) => o._id === menu);
        if (!so) return null;
        const go = (fn) => () => { setMenu(null); fn(); };
        const live = so.status !== 'cancelled';
        const open = live && so.status !== 'delivered';
        return (
          <div className="modal sheetwrap" onClick={() => setMenu(null)}>
            <div className="sheet actions" onClick={(e) => e.stopPropagation()}>
              <strong>{so.customerName}</strong>
              {!live && <button className="act" onClick={go(() => update(so._id, { status: 'new' }))}>Restore order</button>}
              {live && so.paymentStatus === 'unpaid' && <button className="act" onClick={go(() => update(so._id, { paymentStatus: 'paid' }))}>Mark paid</button>}
              {live && so.paymentStatus === 'paid' && <button className="act" onClick={go(() => update(so._id, { paymentStatus: 'unpaid' }))}>Mark unpaid</button>}
              {live && PREV[so.status] && <button className="act" onClick={go(() => update(so._id, { status: PREV[so.status] }))}>Move back to {PREV[so.status]}</button>}
              {open && <Link className="act" to={`/orders/${so._id}/edit`}>Edit order</Link>}
              {so.status === 'ready' && <button className="act" onClick={go(() => setDlg({ order: so, type: 'ready' }))}>Send ready message</button>}
              {live && so.paymentStatus === 'unpaid' && <button className="act" onClick={go(() => setDlg({ order: so, type: 'payment' }))}>Payment reminder</button>}
              {open && <button className="act danger" onClick={() => cancel(so._id)}>Cancel order</button>}
            </div>
          </div>
        );
      })()}

      {toast && (
        <div className="toast" role="status">
          <span>{toast.text}</span>
          <button onClick={toast.undo}>Undo</button>
        </div>
      )}

      {dlg && <SendDialog order={dlg.order} type={dlg.type} brand={brand} onClose={() => setDlg(null)} onError={setError} />}
    </main>
  );
}