import { useState } from 'react';
import { applyAccent } from './theme';

const COLOURS = [
  ['Red', '#f43f3f'], ['Orange', '#f97316'], ['Rose', '#e11d74'], ['Violet', '#7c3aed'],
  ['Indigo', '#4f46e5'], ['Blue', '#2563eb'], ['Teal', '#0f766e'], ['Emerald', '#059669'],
];

const start = () => { try { return localStorage.getItem('orderpal_accent') || '#f43f3f'; } catch { return '#f43f3f'; } };

export default function AccentPicker() {
  const [cur, setCur] = useState(start);
  const [saved, setSaved] = useState(false);

  const live = (hex) => { setCur(hex); applyAccent(hex); setSaved(false); };
  const save = async (hex) => {
    const t = localStorage.getItem('orderpal_token');
    const r = await fetch('/api/brand', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
      body: JSON.stringify({ accent: hex }),
    });
    setSaved(r.ok);
  };
  const choose = (hex) => { live(hex); save(hex); };

  return (
    <section className="card">
      <div className="row between"><strong>Brand colour</strong>{saved && <span className="badge paid">Saved</span>}</div>
      <p className="muted">Pick the colour that matches your business. The app and your posters will use it.</p>
      <div className="swatches">
        {COLOURS.map(([name, hex]) => (
          <button key={hex} type="button" className={'sw' + (cur.toLowerCase() === hex ? ' on' : '')}
            style={{ background: hex }} aria-label={name} onClick={() => choose(hex)} />
        ))}
      </div>
      <label className="custom">Custom colour
        <input type="color" value={cur} onChange={(e) => live(e.target.value)} onBlur={() => save(cur)} />
      </label>
    </section>
  );
}