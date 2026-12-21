import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../Icons';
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
    if (d < todayStr) attention.push({ o, level: 3, text: 'Overdue, pickup date passed' });
    else if (d === todayStr && o.status === 'new') attention.push({ o, level: 3, text: 'Due today, not ready yet' });
    else if (d === todayStr && o.paymentStatus === 'unpaid') attention.push({ o, level: 2, text: 'Due today, unpaid' });
    else if (d === tomorrowStr && o.status === 'new') attention.push({ o, level: 1, text: 'Due tomorrow' });
  });
  attention.sort((a, b) => b.level - a.level);
  const closing = windows.filter((w) => { const t = new Date(w.closesAt) - Date.now(); return t > 0 && t < 864e5; });

  const title = brand.businessName || brand.name || 'Your business';
  const dateText = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <main className="home">
      <header className="top">
        <Avatar src={brand.avatar} onChange={changeAvatar} size={60} />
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

              {(attention.length > 0 || closing.length > 0) && (
        <section className="attn">
          <div className="row between"><h2>Needs attention</h2><span className="count">{attention.length + closing.length}</span></div>
          {closing.map((w) => (
            <Link key={w._id} to="/windows" className="arow l1">
              <i /><span>Orders for <b>{w.pickupDate.slice(0, 10)}</b> close at {new Date(w.closesAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
            </Link>
          ))}
          {attention.slice(0, 5).map(({ o, level, text }) => (
            <Link key={o._id} to={`/orders?focus=${o._id}`} className={'arow l' + level}>
              <i /><span><b>{o.customerName}</b> · {text}</span>
            </Link>
          ))}
          {attention.length > 5 && <Link to="/orders" className="muted">+{attention.length - 5} more</Link>}
        </section>
      )}

      {review > 0 && (
        <Link to="/orders" className="notice warn alert"><Icon name="alert" size={20} /> {review} order{review > 1 ? 's' : ''} need review</Link>
      )}

       
      <div className="tiles">
        <Link to="/orders" className="tile"><i className="ibox"><Icon name="orders" /></i><span>Orders</span></Link>
        <Link to="/items" className="tile"><i className="ibox"><Icon name="items" /></i><span>Items</span></Link>
        <Link to="/windows" className="tile"><i className="ibox"><Icon name="clock" /></i><span>Order windows</span></Link>
        <Link to="/settings" className="tile"><i className="ibox"><Icon name="settings" /></i><span>Settings</span></Link>
      </div>

      <div className="row between sec"><h2>Today's orders</h2><Link to="/orders">See all</Link></div>
      {open.length === 0 ? (
<EmptyState title={todays.length > 0 ? 'All done for today' : 'Nothing due today'} sub="New orders will show up here." />      ) : (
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
    </main>
  );
}