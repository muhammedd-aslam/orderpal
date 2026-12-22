import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { cache } from '../cache';
import { Icon } from '../Icons';
import { resizeImage } from '../imageUtils';
import OrderForm from '../OrderForm';

const localDate = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const blank = () => ({
  fields: { customerName: '', phone: '', pickupDate: localDate(new Date()), fulfilment: 'pickup', address: '', notes: '' },
  qty: {},
});

export default function NewOrder() {
  const [items, setItems] = useState(cache.itemsList || null);
  const [init, setInit] = useState(blank);
  const [ver, setVer] = useState(0);
  const [scan, setScan] = useState({ busy: false, msg: '', warn: '' });

  useEffect(() => {
    api('/items').then((l) => { cache.itemsList = l; setItems(l); }).catch(() => setItems([]));
  }, []);

  const save = async (payload) => {
    const o = await api('/orders', { method: 'POST', body: payload });
    return o.flagged ? { kind: 'warn', text: `Saved. Needs review: ${o.flagReason}` } : { kind: 'ok', text: 'Order saved' };
  };

  const onFile = async (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setScan({ busy: true, msg: '', warn: '' });
    try {
      const image = await resizeImage(f, { max: 1200, quality: 0.75 });
      const r = await api('/orders/scan', { method: 'POST', body: { image } });
      const b = blank();
      setInit({ fields: { ...b.fields, ...r.fields }, qty: Object.fromEntries(r.lines.map((l) => [l.item, l.quantity])) });
      setVer((v) => v + 1);
      setScan({
        busy: false,
        msg: 'Filled from your screenshot. Please check everything, then save.',
        warn: [r.unmatched.length ? `Not matched to your items: ${r.unmatched.join(', ')}` : '', ...r.unsure].filter(Boolean).join(' · '),      });
    } catch (err) {
      setScan({ busy: false, msg: '', warn: err.message });
    }
  };

  return (
    <main className="page">
      <Link to="/" className="back">← Back</Link>
      <h1>New order</h1>

      <label className={'scan' + (scan.busy ? ' busy' : '')}>
        <Icon name="camera" size={26} />
        <span>
          {scan.busy ? 'Reading the chat…' : 'Fill from a chat screenshot'}
          <small>Upload a WhatsApp screenshot. You check it before saving.</small>
        </span>
        <input type="file" accept="image/*" hidden disabled={scan.busy} onChange={onFile} />
      </label>
      {scan.msg && <div className="notice ok">{scan.msg}</div>}
      {scan.warn && <div className="notice warn">{scan.warn}</div>}

      {items === null ? (
        <p className="muted center">Loading...</p>
      ) : (
        <OrderForm key={ver} items={items} initial={init} resetTo={blank()} submitLabel="Save order" onSubmit={save} resetOnSave />
      )}
    </main>
  );
}