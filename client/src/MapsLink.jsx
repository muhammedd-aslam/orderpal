import { useEffect, useState } from 'react';

const auth = () => ({ 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('orderpal_token') });

export default function MapsLink() {
  const [link, setLink] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    fetch('/api/brand', { headers: auth() }).then((r) => r.json()).then((b) => setLink(b.mapsLink || '')).catch(() => {});
  }, []);

  const save = async () => {
    const r = await fetch('/api/brand', { method: 'PUT', headers: auth(), body: JSON.stringify({ mapsLink: link.trim() }) });
    setMsg(r.ok ? 'Saved' : (await r.json()).error);
  };

  return (
    <section className="card">
      <strong>Google Maps location</strong>
      <p className="muted">In Google Maps open your business, tap Share, then Copy link, and paste it here. It's only sent when you tick "Location" before a message.</p>
      <input type="url" placeholder="https://maps.app.goo.gl/..." value={link} onChange={(e) => setLink(e.target.value)} />
      <div className="row">
        <button type="button" onClick={save}>Save</button>
        {link && <a className="btnlink" href={link} target="_blank" rel="noreferrer">Test link</a>}
      </div>
      {msg && <span className="muted">{msg}</span>}
    </section>
  );
}