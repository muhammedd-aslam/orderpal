import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import OrderForm from '../OrderForm';

export default function EditOrder() {
  const { id } = useParams();
  const [data, setData] = useState(null);

  useEffect(() => {
    Promise.all([api('/orders'), api('/items')])
      .then(([orders, items]) => {
        const order = orders.find((o) => o._id === id);
        setData(order ? { order, items } : { missing: true });
      })
      .catch(() => setData({ missing: true }));
  }, [id]);

  if (!data) return <main className="page"><p className="muted center">Loading...</p></main>;
  if (data.missing) return <main className="page"><Link to="/orders" className="back">← Back</Link><p>Order not found.</p></main>;

  const { order } = data;
  const list = data.items.map((i) => {
    const l = order.lines.find((x) => x.item === i._id);
    return l ? { ...i, name: l.name, price: l.price } : i;
  });
  order.lines.forEach((l) => {
    if (!list.some((i) => i._id === l.item)) list.push({ _id: l.item, name: l.name, price: l.price, image: '' });
  });
  const qty = Object.fromEntries(order.lines.map((l) => [l.item, l.quantity]));

  const save = async (payload) => {
    await api(`/orders/${id}/edit`, { method: 'PUT', body: payload });
    return { kind: 'ok', text: 'Changes saved' };
  };

  return (
    <main className="page">
      <Link to="/orders" className="back">← Back to orders</Link>
      <h1>Edit order</h1>
      <OrderForm
        items={list}
        submitLabel="Save changes"
        onSubmit={save}
        initial={{
          fields: {
            customerName: order.customerName, phone: order.phone, pickupDate: order.pickupDate.slice(0, 10),
            fulfilment: order.fulfilment, address: order.address || '', notes: order.notes || '',
          },
          qty,
        }}
      />
    </main>
  );
}