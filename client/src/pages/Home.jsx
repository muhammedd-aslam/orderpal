import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import Parcel from '../Parcel';
import {Icon} from '../Icons';
import CountUp from '../CountUp';

const money = (n) => 'Rs. ' + (n || 0).toLocaleString('en-US');
const day = (d) => new Date(d).toLocaleDateString('en-CA');

export default function Home() {
  const [orders, setOrders] = useState([]);
  const [me, setMe] = useState(null);

  useEffect(() => {
    api('/orders').then((r) => setOrders(Array.isArray(r) ? r : r.orders || [])).catch(() => {});
    api('/me').then(setMe).catch(() => {});
  }, []);

  const live = orders.filter((o) => o.status !== 'cancelled');
  const today = day(new Date());
  const dueToday = live.filter((o) => day(o.pickupDate) === today).length;
  const unpaid = live.filter((o) => o.paymentStatus !== 'paid').reduce((s, o) => s + o.total, 0);
  const received = live.filter((o) => o.paymentStatus === 'paid').reduce((s, o) => s + o.total, 0);
  const review = live.filter((o) => o.flagged).length;
  const name = me?.name || me?.seller?.name || 'there';

  const logout = () => { localStorage.removeItem('orderpal_token'); window.location.href = '/login'; };

  return (
    <main className="home">
      <p className="muted">Hi, {name} </p>
      <section className="hero">
        <div>
        <div className="muted light">Due today</div>
        <div className="big"><CountUp to={dueToday} /></div>
        <div className="pair"><span>Unpaid</span><b><CountUp to={unpaid} format={money} /></b></div>
        <div className="pair"><span>Received</span><b><CountUp to={received} format={money} /></b></div></div>
        <div className="hero-parcel"><Parcel /></div>
      </section>

      {review > 0 && (
  <Link to="/orders" className="notice warn alert"><Icon name="alert" size={20} /> {review} order{review > 1 ? 's' : ''} need review</Link>
)}

<div className="tiles">
  <Link to="/orders" className="tile"><i className="ibox"><Icon name="orders" /></i><span>Orders</span></Link>
  <Link to="/items" className="tile"><i className="ibox"><Icon name="items" /></i><span>Items</span></Link>
  <Link to="/windows" className="tile"><i className="ibox"><Icon name="clock" /></i><span>Order windows</span></Link>
  <Link to="/settings" className="tile"><i className="ibox"><Icon name="settings" /></i><span>Settings</span></Link>
</div>
      <button className="link" onClick={logout}>Log out</button>
    </main>
  );
}