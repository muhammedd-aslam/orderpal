import { NavLink, useLocation } from 'react-router-dom';
import { Icon } from './Icons';

export default function Nav() {
  useLocation();
  let token = null;
  try { token = localStorage.getItem('orderpal_token'); } catch { /* ignore */ }
  if (!token) return null;
  return (
    <nav className="nav">
      <NavLink to="/" end><Icon name="home" /><span>Home</span></NavLink>
      <NavLink to="/orders"><Icon name="orders" /><span>Orders</span></NavLink>
      <NavLink to="/orders/new" className="plus" aria-label="New order"><Icon name="plus" size={26} /></NavLink>
      <NavLink to="/items"><Icon name="items" /><span>Items</span></NavLink>
      <NavLink to="/settings"><Icon name="settings" /><span>Settings</span></NavLink>
    </nav>
  );
}