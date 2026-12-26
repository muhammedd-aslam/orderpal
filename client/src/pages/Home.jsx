import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import Parcel from '../Parcel';
import CountUp from '../CountUp';
import Avatar from '../Avatar';
import OrderLines from '../OrderLines';
import EmptyState from '../EmptyState';
import { cache } from '../cache';
import useTilt from '../useTilt';

const money = (n) => 'Rs. ' + (n || 0).toLocaleString('en-US');
const day = (d) => new Date(d).toLocaleDateString('en-CA');
const authHeaders = () => ({ 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('orderpal_token') });

export default function Home() {
  const tiltRef = useTilt();
  const [windows, setWindows] = useState([]);
  const [orders, setOrders] = useState(cache.orders || []);
  const [brand, setBrand] = useState(cache.brand || {});
  const [images, setImages] = useState({});

  useEffect(() => {
    api('/windows').then((w) => setWindows(Array.isArray(w) ? w : [])).catch(() => {});
    api('/orders').then((r) => { const l = Array.isArray(r) ? r : r.orders || []; cache.orders = l; setOrders(l); }).catch(() => {});
    api('/brand').then((b) => { cache.brand = b; setBrand(b); }).catch(() => {});
    api('/items').then((l) => setImages(Object.fromEntries(l.map((i) => [i._id, i.image])))).catch(() => {});
  }, []);

  const changeAvatar = async (avatar) => {
    setBrand((b) => ({ ...b, avatar }));
    await fetch('/api/brand', { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ avatar }) });
  };

  const live = orders.filter((o) => o.status !== 'cancelled');
  const todays = live.filter((o) => day(o.pickupDate) === day(new Date()));
  const open = todays.filter((o) => !(o.status === 'delivered' && o.paymentStatus === 'paid'));
  const unpaid = live.filter((o) => o.paymentStatus !== 'paid').reduce((s, o) => s + o.total, 0);
  const received = live.filter((o) => o.paymentStatus === 'paid').reduce((s, o) => s + o.total, 0);
  const review = live.filter((o) => o.flagged).length;
  const todayStr = day(new Date());
  const tomorrowStr = day(new Date(Date.now() + 864e5));

  const attention = [];
  live.forEach((o) => {
    if (o.status === 'delivered') {
      if (o.paymentStatus === 'unpaid') attention.push({ o, level: 2, text: 'Delivered but unpaid' });
      return;
    }
    const d = day(o.pickupDate);
    if (d < todayStr) attention.push({ o, level: 3, text: 'Overdue', overdue: true });
    else if (d === todayStr && o.status === 'new') attention.push({ o, level: 3, text: 'Due today, not ready yet' });
    else if (d === todayStr && o.paymentStatus === 'unpaid') attention.push({ o, level: 2, text: 'Due today, unpaid' });
    else if (d === tomorrowStr && o.status === 'new') attention.push({ o, level: 1, text: 'Due tomorrow' });
  });

  // Build the rows: several overdue orders collapse into one row
  const rows = [];
  const overdue = attention.filter((a) => a.overdue);
  if (overdue.length > 1) rows.push({ key: 'od', to: '/orders', level: 3, node: <><b>{overdue.length} orders</b> are overdue</> });
  attention.forEach(({ o, level, text }) => {
    if (o.status !== 'delivered' && day(o.pickupDate) < todayStr && overdue.length > 1) return;
    rows.push({ key: o._id, to: `/orders?focus=${o._id}`, level, node: <><b>{o.customerName}</b> · {text === 'Overdue' ? 'Overdue' : text}</> });
  });
  windows
    .filter((w) => { const t = new Date(w.closesAt) - Date.now(); return t > 0 && t < 864e5; })
    .forEach((w) => rows.push({
      key: 'w' + w._id, to: '/windows', level: 1,
      node: <>Orders for <b>{w.pickupDate.slice(0, 10)}</b> close at {new Date(w.closesAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</>,
    }));
  if (review > 0) rows.push({ key: 'rv', to: '/orders', level: 2, node: <><b>{review} order{review > 1 ? 's' : ''}</b> need review</> });
  rows.sort((a, b) => b.level - a.level);
  const shown = rows.slice(0, 3);

  const title = brand.businessName || brand.name || 'Your business';
  const dateText = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <main className="home">
      <header className="top">
        <Avatar src={brand.avatar} onChange={changeAvatar} size={56} />
        <div>
          <h1 className="biz">{title}</h1>
          <div className="muted">{dateText}</div>
        </div>
      </header>

            <section className="hero">
        <div>
          <div className="muted light">Due today</div>
          <div className="big"><CountUp to={open.length} /></div>
          <div className="pair"><span>Unpaid</span><b><CountUp to={unpaid} format={money} /></b></div>
          <div className="pair"><span>Received</span><b><CountUp to={received} format={money} /></b></div>
        </div>
        <div className="hero-parcel" ref={tiltRef}><Parcel /></div>
      </section>

      {rows.length > 0 && (
        <>
          <div className="sect"><h2>Needs attention</h2><span className="count">{rows.length}</span></div>
          <div className="attn2">
            {shown.map((r) => (
              <Link key={r.key} to={r.to} className="frow"><i className={'dot l' + r.level} /><span>{r.node}</span></Link>
            ))}
          </div>
          {rows.length > 3 && <Link to="/orders" className="more">See all {rows.length}</Link>}
        </>
      )}

      <div className="sect"><h2>Today's orders</h2><Link to="/orders">See all</Link></div>
      {open.length === 0 ? (
        <EmptyState title={todays.length > 0 ? 'All done for today' : 'Nothing due today'} sub="New orders will show up here." />
      ) : (
               <ul className="list">
          {open.map((o) => (
            <li key={o._id}>
              <Link to={`/orders?focus=${o._id}`} className="card tap">
                <div className="row between"><strong>{o.customerName}</strong><b>{money(o.total)}</b></div>
                <OrderLines lines={o.lines || []} images={images} />
                <div className="row">
                  <span className="badge">{o.status}</span>
                  <span className={'badge ' + o.paymentStatus}>{o.paymentStatus}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link to="/windows" className="more quiet">Manage order windows</Link>
    </main>
  );
}