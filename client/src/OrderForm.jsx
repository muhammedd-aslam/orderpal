import { useMemo, useRef, useState } from 'react';
import { Icon } from './Icons';
import SuccessBurst from './SuccessBurst';

const money = (n) => 'Rs. ' + n.toLocaleString('en-US');
const HOW = [['pickup', 'Pickup'], ['pickme_flash', 'PickMe Flash'], ['uber_parcel', 'Uber Parcel']];

export default function OrderForm({ items, initial, submitLabel, onSubmit, resetOnSave, resetTo }) {
  const [f, setF] = useState(initial.fields);
  const [qty, setQty] = useState(initial.qty);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const noteRef = useRef(null);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setQtyOf = (id, n) => setQty({ ...qty, [id]: Math.max(0, Math.min(999, n || 0)) });
  const bump = (id, d) => setQtyOf(id, (qty[id] || 0) + d);
  const typed = (id) => (e) => setQtyOf(id, parseInt(e.target.value.replace(/\D/g, '') || '0', 10));

  const cats = useMemo(() => [...new Set(items.map((i) => i.category).filter(Boolean))].sort(), [items]);
  const needle = q.trim().toLowerCase();
  // picked items always stay visible, so a search never hides what is already in the order
  const shown = items.filter((i) => {
    if (qty[i._id] > 0) return true;
    if (i.available === false) return false;
    if (cat !== 'all' && i.category !== cat) return false;
    return !needle || i.name.toLowerCase().includes(needle);
  });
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
      if (resetOnSave) { const r = resetTo || initial; setF(r.fields); setQty(r.qty); setQ(''); setCat('all'); }
      setTimeout(() => noteRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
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

           <input
        type="search" placeholder="Search items" value={q}
        onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }}
      />
      {cats.length > 0 && (
        <div className="tabs pickchips">
          <button type="button" className={cat === 'all' ? 'tab active' : 'tab'} onClick={() => setCat('all')}>All</button>
          {cats.map((c) => (
            <button type="button" key={c} className={cat === c ? 'tab active' : 'tab'} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
      )}

      <div className="card pick-list">
        {items.length === 0 && <span className="muted">Add items first.</span>}
        {items.length > 0 && shown.length === 0 && <span className="muted">No items match.</span>}
        {shown.map((i) => (
          <div key={i._id} className="qty-row">
            <div className="itemrow">
              <span className="mini big">{i.image ? <img src={i.image} alt="" /> : <Icon name="items" size={16} />}</span>
              <div><strong>{i.name}</strong><div className="muted">{money(i.price)}</div></div>
            </div>
            <div className="qty">
              <button type="button" className="qbtn" aria-label="Remove one" disabled={!qty[i._id]} onClick={() => bump(i._id, -1)}>−</button>
              <input
                className="qin" type="text" inputMode="numeric" placeholder="0" aria-label={`Quantity of ${i.name}`}
                value={qty[i._id] ? qty[i._id] : ''} onChange={typed(i._id)} onFocus={(e) => e.target.select()}
              />
              <button type="button" className="qbtn" aria-label="Add one" onClick={() => bump(i._id, 1)}>+</button>
            </div>
          </div>
        ))}
      </div>

      <input placeholder="Notes (optional)" value={f.notes} onChange={set('notes')} />
      <div className="total">Total: {money(total)}</div>
      {error && <p className="error" role="alert">{error}</p>}
      <button disabled={busy}>{busy ? 'Saving...' : submitLabel}</button>
      {notice && (
        <div ref={noteRef} className={'notice ' + notice.kind}>
          {notice.kind === 'ok' && <SuccessBurst />}
          <span>{notice.text}</span>
        </div>
      )}
    </form>
  );
}