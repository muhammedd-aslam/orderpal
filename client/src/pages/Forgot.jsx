import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Forgot() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    await fetch('/api/auth/forgot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
    setSent(true);
  };
  return (
    <main className="auth">
      <h1>Forgot password?</h1>
      <p className="tagline">We'll email you a reset link.</p>
      {sent ? (
        <p className="notice ok">If that email has an account, a reset link is on its way. It works for 30 minutes.</p>
      ) : (
        <form onSubmit={submit}>
          <input type="email" placeholder="Your email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <button>Send reset link</button>
        </form>
      )}
      <p><Link to="/login">Back to login</Link></p>
    </main>
  );
}