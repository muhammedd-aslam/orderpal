const KEY = 'orderpal_accent';
const VARS = ['--a1', '--a2', '--a3', '--accent'];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (h, t, p) => {
  const a = rgb(h), b = rgb(t);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * p).toString(16).padStart(2, '0')).join('');
};

export function applyAccent(hex) {
  const s = document.documentElement.style;
  s.setProperty('--a2', hex);
  s.setProperty('--accent', hex);
  s.setProperty('--a1', mix(hex, '#ffffff', 0.25));
  s.setProperty('--a3', mix(hex, '#000000', 0.22));
  try { localStorage.setItem(KEY, hex); } catch { /* ignore */ }
}

export function resetAccent() {
  VARS.forEach((v) => document.documentElement.style.removeProperty(v));
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

export function loadSavedAccent() {
  try { const h = localStorage.getItem(KEY); if (h) applyAccent(h); } catch { /* ignore */ }
}

export async function syncAccent() {
  try {
    const t = localStorage.getItem('orderpal_token');
    if (!t) return;
    const r = await fetch('/api/brand', { headers: { Authorization: 'Bearer ' + t } });
    if (!r.ok) return;
    const { accent } = await r.json();
    accent ? applyAccent(accent) : resetAccent();
  } catch { /* ignore */ }
}