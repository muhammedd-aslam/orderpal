import { useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import PasswordInput from '../PasswordInput';
import Parcel3D from '../Parcel3d';

export default function Login() {
  const { seller, login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (seller) return <Navigate to="/" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const isRegister = mode === 'register';

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (isRegister && form.password !== confirm) return setError('Passwords do not match');
    setBusy(true);
    try {
      if (!isRegister) await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const switchMode = () => {
    setMode(isRegister ? 'login' : 'register');
    setError('');
    setConfirm('');
  };

  const tilt = (e) => {
  const s = e.currentTarget.style;
  s.setProperty('--ry', ((e.clientX / window.innerWidth) - 0.5) * 30 + 'deg');
  s.setProperty('--rx', -((e.clientY / window.innerHeight) - 0.5) * 30 + 'deg');
};
const untilt = (e) => {
  e.currentTarget.style.setProperty('--ry', '0deg');
  e.currentTarget.style.setProperty('--rx', '0deg');
};

  return (
    <main className="auth" onPointerMove={tilt} onPointerLeave={untilt}>
      <div className="stage"><Parcel3D /><div className="ground" /></div>
      <h1>OrderPal</h1>
      <p className="tagline">Never lose a pre-order again.</p>
      <form onSubmit={submit}>
        {isRegister && (
          <input placeholder="Your name" value={form.name} onChange={set('name')} required />
        )}
        <input type="email" placeholder="Email" value={form.email} onChange={set('email')} required />
        <PasswordInput
          placeholder="Password (8+ characters)"
          value={form.password}
          onChange={set('password')}
          minLength={8}
          required
        />
        {isRegister && (
          <PasswordInput
            placeholder="Confirm password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            required
          />
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>
          {busy ? 'Please wait...' : isRegister ? 'Create account' : 'Log in'}
        </button>
      </form>
      <button className="link" onClick={switchMode}>
        {isRegister ? 'Have an account? Log in' : 'New here? Create an account'}
      </button>
      {!isRegister && <p><Link to="/forgot">Forgot password?</Link></p>}
    </main>
  );
}