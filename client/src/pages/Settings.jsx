import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import AccentPicker from '../AccentPicker';
import LogoutButton from '../LogoutButton';
import MapsLink from '../MapsLink';

export default function Settings() {
  const [form, setForm] = useState({ businessName: '', pickupLocation: '', paymentDetails: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api('/me')
      .then((s) =>
        setForm({
          businessName: s.businessName || '',
          pickupLocation: s.pickupLocation || '',
          paymentDetails: s.paymentDetails || '',
        })
      )
      .catch((e) => setError(e.message));
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setMsg('');
    setError('');
    try {
      await api('/settings', { method: 'PUT', body: form });
      setMsg('Saved');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="page">
      <Link to="/" className="back">← Back</Link>
      <h1>Settings</h1>
      <p className="muted">These appear in the WhatsApp messages you send.</p>
      <form onSubmit={save}>
        <label>Business name
          <input value={form.businessName} onChange={set('businessName')} placeholder="e.g. Nadee Bakes" />
        </label>
        <label>Pickup location
          <input value={form.pickupLocation} onChange={set('pickupLocation')} placeholder="e.g. Mount Lavinia" />
        </label>
        <label>Payment details
          <input value={form.paymentDetails} onChange={set('paymentDetails')} placeholder="e.g. Bank transfer to 1234567890" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        {msg && <p className="notice ok" role="status">{msg}</p>}
        <button>Save settings</button>
      </form>
      <MapsLink />
      <AccentPicker />
      <LogoutButton />
    </main>
  );
}