import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

const money = (n) => 'Rs. ' + n.toLocaleString('en-US');
const byName = (a, b) => a.name.localeCompare(b.name);

export default function Items() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [editId, setEditId] = useState(null);
  const [edit, setEdit] = useState({ name: '', price: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    api('/items').then(setItems).catch((e) => setError(e.message));
  }, []);

  const add = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const item = await api('/items', { method: 'POST', body: { name, price: Number(price) } });
      setItems([...items, item].sort(byName));
      setName('');
      setPrice('');
    } catch (err) {
      setError(err.message);
    }
  };

  const save = async (id, changes) => {
    setError('');
    try {
      const item = await api(`/items/${id}`, { method: 'PUT', body: changes });
      setItems(items.map((i) => (i._id === id ? item : i)).sort(byName));
      setEditId(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (id) => {
    if (!confirm('Delete this item?')) return;
    try {
      await api(`/items/${id}`, { method: 'DELETE' });
      setItems(items.filter((i) => i._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <main className="page">
      <Link to="/" className="back">← Back</Link>
      <h1>Items</h1>

      <form onSubmit={add}>
        <input placeholder="Item name (e.g. Cookie box 12)" value={name} onChange={(e) => setName(e.target.value)} required />
        <input type="number" min="0" placeholder="Price (Rs.)" value={price} onChange={(e) => setPrice(e.target.value)} required />
        <button>Add item</button>
      </form>
      {error && <p className="error" role="alert">{error}</p>}

      <ul className="list">
        {items.length === 0 && <li className="muted">No items yet. Add your first one above.</li>}
        {items.map((i) => (
          <li key={i._id} className="card">
            {editId === i._id ? (
              <>
                <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
                <input type="number" min="0" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} />
                <div className="row">
                  <button onClick={() => save(i._id, { name: edit.name, price: Number(edit.price) })}>Save</button>
                  <button className="ghost" onClick={() => setEditId(null)}>Cancel</button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <strong>{i.name}</strong>
                  <div className="muted">{money(i.price)}{!i.available && ' · Sold out'}</div>
                </div>
                <div className="row">
                  <button className="ghost" onClick={() => save(i._id, { available: !i.available })}>
                    {i.available ? 'Sold out' : 'Available'}
                  </button>
                  <button className="ghost" onClick={() => { setEditId(i._id); setEdit({ name: i.name, price: String(i.price) }); }}>Edit</button>
                  <button className="ghost danger" onClick={() => remove(i._id)}>Delete</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}