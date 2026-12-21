import { useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Icon } from './Icons';
import { syncAccent } from './theme';

const Tab = ({ to, icon, label, end }) => (
  <NavLink to={to} end={end}>
    {({ isActive }) => (
      <>
        {isActive && <motion.i layoutId="navpill" className="pill" transition={{ type: 'spring', stiffness: 520, damping: 38 }} />}
        <Icon name={icon} /><span>{label}</span>
      </>
    )}
  </NavLink>
);

export default function Nav() {
  useLocation();
  let token = null;
  try { token = localStorage.getItem('orderpal_token'); } catch { /* ignore */ }
  useEffect(() => { if (token) syncAccent(); }, [token]);
  if (!token) return null;
  return (
    <nav className="nav">
      <Tab to="/" icon="home" label="Home" end />
      <Tab to="/orders" icon="orders" label="Orders" end />
      <NavLink to="/orders/new" className="plus" aria-label="New order"><Icon name="plus" size={26} /></NavLink>
      <Tab to="/items" icon="items" label="Items" />
      <Tab to="/settings" icon="settings" label="Settings" />
    </nav>
  );
}