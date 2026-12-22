import { useRef, useState } from 'react';
import { Icon } from './Icons';
import {AnimatePresence, motion} from 'framer-motion';
import CountUp from './CountUp';
import SuccessBurst from './SuccessBurst';

const money = (n) => 'Rs. ' + n.toLocaleString('en-US');
const HOW = [['pickup', 'Pickup'], ['pickme_flash', 'PickMe Flash'], ['uber_parcel', 'Uber Parcel']];

export default function OrderForm({ items, initial, submitLabel, onSubmit, resetOnSave, resetTo }) {
  const [f, setF] = useState(initial.fields);
  const [qty, setQty] = useState(initial.qty);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const noteRef = useRef(null);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const bump = (id, d) => setQty({ ...qty, [id]: Math.max(0, (qty[id] || 0) + d) });
  const shown = items.filter((i) => i.available !== false || qty[i._id] > 0);
  const total = items.reduce((s, i) => s + (qty[i._id] || 0) * i.price, 0);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setNotice(null);
    const lines = items.filter((i) => qty[i._id] > 0).map((i) => ({ item: i._id, quantity: qty[i._id] }));
    if (lines.length === 0) return setError('Pick at least one item');
    if (f.fulfilment !== 'pickup' && !f.address.trim()) return setError('Address is required for delivery');
    const payload = { customerName: f.customerName, phone: f.phone, pickupDate: f.pickupDate, fulfilment: f.fulfilment, lines };
    if (f.fulfilment !== 'pickup') payload.address = f.address;
    if (f.notes.trim()) payload.notes = f.notes;
    setBusy(true);
    try {
      setNotice(await onSubmit(payload));
      if (resetOnSave) { const r = resetTo || initial; setF(r.fields); setQty(r.qty); }      setTimeout(() => noteRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <input placeholder="Customer name" value={f.customerName} onChange={set('customerName')} required />
      <div className="pw">
        <input type="tel" placeholder="Phone (e.g. 0771234567)" value={f.phone} onChange={set('phone')} required />
        <button type="button" className="eye" aria-label="Paste copied number" onClick={async () => {
          try { const t = await navigator.clipboard.readText(); setF({ ...f, phone: t.replace(/[^\d+]/g, '') }); } catch { /* clipboard blocked */ }
        }}><Icon name="orders" size={20} /></button>
      </div>
            <label>Date
        <input type="date" value={f.pickupDate} onChange={set('pickupDate')} required />
      </label>
      <label>How will they get it?
        <select value={f.fulfilment} onChange={set('fulfilment')}>
          {HOW.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      {f.fulfilment !== 'pickup' && <input placeholder="Delivery address" value={f.address} onChange={set('address')} />}

      <div className="card">
        {shown.length === 0 && <span className="muted">Add items first.</span>}
        {shown.map((i) => (
          <div key={i._id} className="qty-row">
            <div className="itemrow">
              <span className="mini big">{i.image ? <img src={i.image} alt="" /> : <Icon name="items" size={16} />}</span>
              <div><strong>{i.name}</strong><div className="muted">{money(i.price)}</div></div>
            </div>
            <div className="qty">
              <button type="button" aria-label="Remove one" onClick={() => bump(i._id, -1)}>−</button>
              <span className="num">
                <AnimatePresence mode="popLayout" initial={false}>
                <motion.b key={qty[i._id] || 0} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.15 }}>
                {qty[i._id] || 0}
                 </motion.b>
                </AnimatePresence>
                </span>
              <button type="button" aria-label="Add one" onClick={() => bump(i._id, 1)}>+</button>
            </div>
          </div>
        ))}
      </div>

      <input placeholder="Notes (optional)" value={f.notes} onChange={set('notes')} />
      <div className="total">Total: <CountUp to={total} format={money} /></div>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Saving...' : submitLabel}</button>
{notice && (
  <div ref={noteRef} className={'notice ' + notice.kind}>
    {notice.kind === 'ok' && <SuccessBurst />}
    <span>{notice.text}</span>
  </div>
)}    </form>
  );
}