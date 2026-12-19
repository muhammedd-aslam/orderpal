import { useState } from 'react';
import { Icon } from './Icons';

export default function LogoutButton() {
  const [open, setOpen] = useState(false);
  const out = () => {
    try { localStorage.removeItem('orderpal_token'); } catch { /* ignore */ }
    window.location.href = '/login';
  };
  return (
    <>
      <button type="button" className="ghost danger logout" onClick={() => setOpen(true)}><Icon name="logout" size={18} /> Log out</button>
      {open && (
        <div className="modal" onClick={() => setOpen(false)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <h2>Log out?</h2>
            <p className="muted">You'll need to sign in again to see your orders.</p>
            <div className="row">
              <button type="button" className="ghost" onClick={() => setOpen(false)}>Stay</button>
              <button type="button" onClick={out}>Log out</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}