import { useAuth } from '../AuthContext';
import {Link} from 'react-router-dom';

export default function Home() {
  const { seller, logout } = useAuth();
  return (
    <main className="page">
      <h1>Hi, {seller.name}</h1>
      <p>Your orders will appear here.</p>
      <p><Link to="/orders">Orders</Link></p>
      <p><Link to="/orders/new">+ New order</Link></p>
      <p><Link to="/items">Manage items</Link></p>
      <p><Link to="/windows">Order windows</Link></p>
      <p><Link to="/settings">Settings</Link></p>
      <button onClick={logout}>Log out</button>
    </main>
  );
}