import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PasswordInput from '../PasswordInput';

export default function Reset() {
  const [q] = useSearchParams();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) return setError('Passwords do not match');
    const r = await fetch('/api/auth/reset', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: q.get('email'), token: q.get('token'), password }),
    });
    if (r.ok) setDone(true);
    else setError((await r.json()).error || 'Something went wrong');
  };

  return (
    <main className="auth">
      <h1>New password</h1>
      {done ? (
        <p className="notice ok">Password changed. <Link to="/login">Log in</Link></p>
      ) : (
        <form onSubmit={submit}>
          <PasswordInput placeholder="New password (8+ characters)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
          <PasswordInput placeholder="Confirm new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          {error && <p className="error" role="alert">{error}</p>}
          <button>Change password</button>
        </form>
      )}
    </main>
  );
}