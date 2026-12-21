import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import OrderForm from '../OrderForm';
import { cache } from '../cache';

const localDate = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export default function NewOrder() {
    const [items, setItems] = useState(cache.itemsList || null);
  useEffect(() => { api('/items').then((l) => { cache.itemsList = l; setItems(l); }).catch(() => setItems([])); }, []);
  const save = async (payload) => {
    const o = await api('/orders', { method: 'POST', body: payload });
    return o.flagged ? { kind: 'warn', text: `Saved. Needs review: ${o.flagReason}` } : { kind: 'ok', text: 'Order saved' };
  };

  return (
    <main className="page">
      <Link to="/" className="back">← Back</Link>
      <h1>New order</h1>
      {items === null ? <p className="muted center">Loading...</p> : (
        <OrderForm
          items={items}
          submitLabel="Save order"
          onSubmit={save}
          resetOnSave
          initial={{ fields: { customerName: '', phone: '', pickupDate: localDate(new Date()), fulfilment: 'pickup', address: '', notes: '' }, qty: {} }}
        />
      )}
    </main>
  );
}