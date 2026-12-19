import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../Icons';
import { resizeImage } from '../imageUtils';

const money = (n) => 'Rs. ' + n.toLocaleString('en-US');
const byName = (a, b) => a.name.localeCompare(b.name);

function Photo({ value, onChange }) {
  const pick = async (e) => {
    const f = e.target.files?.[0];
    if (f) onChange(await resizeImage(f, { max: 480, quality: 0.8 }));
    e.target.value = '';
  };
  return (
    <div className="imgpick">
      <div className="thumb">{value ? <img src={value} alt="" /> : <Icon name="camera" size={24} />}</div>
      <label className="filebtn">
        {value ? 'Change photo' : 'Add photo'}
        <input type="file" accept="image/*" hidden onChange={pick} />
      </label>
      {value && <button type="button" className="ghost danger" onClick={() => onChange('')}>Remove</button>}
    </div>
  );
}

export default function Items() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ name: '', price: '', image: '' });
  const [editId, setEditId] = useState(null);
  const [edit, setEdit] = useState({ name: '', price: '', image: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/items').then((l) => setItems([...l].sort(byName))).catch((e) => setError(e.message));
  }, []);

  const add = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = { name: form.name, price: Number(form.price) };
      if (form.image) body.image = form.image;
      const item = await api('/items', { method: 'POST', body });
      setItems([...items, item].sort(byName));
      setForm({ name: '', price: '', image: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const patch = async (id, changes) => {
    setError('');
    try {
      const item = await api(`/items/${id}`, { method: 'PUT', body: changes });
      setItems(items.map((i) => (i._id === id ? item : i)).sort(byName));
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  };

  const saveEdit = async (id) => {
    const ok = await patch(id, { name: edit.name, price: Number(edit.price), image: edit.image || '' });
    if (ok) setEditId(null);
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
        <input placeholder="Item name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
        <input type="number" min="0" placeholder="Price (Rs.)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
        <Photo value={form.image} onChange={(image) => setForm({ ...form, image })} />
        {error && <p className="error" role="alert">{error}</p>}
        <button disabled={busy}>{busy ? 'Saving...' : 'Add item'}</button>
      </form>

      <ul className="list">
        {items.length === 0 && <li className="muted">No items yet.</li>}
        {items.map((i) => (
          <li key={i._id} className="card">
            {editId === i._id ? (
              <>
                <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
                <input type="number" min="0" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} />
                <Photo value={edit.image} onChange={(image) => setEdit({ ...edit, image })} />
                <div className="row">
                  <button onClick={() => saveEdit(i._id)}>Save</button>
                  <button className="ghost" onClick={() => setEditId(null)}>Cancel</button>
                </div>
              </>
            ) : (
              <>
                <div className="itemrow">
                  <div className="thumb">{i.image ? <img src={i.image} alt="" /> : <Icon name="items" />}</div>
                  <div>
                    <strong>{i.name}</strong>
                    <div className="muted">{money(i.price)}{i.available === false && ' · Sold out'}</div>
                  </div>
                </div>
                <div className="row">
                  <button className="ghost" onClick={() => patch(i._id, { available: i.available === false })}>
                    {i.available === false ? 'Back in stock' : 'Mark sold out'}
                  </button>
                  <button className="ghost" onClick={() => { setEditId(i._id); setEdit({ name: i.name, price: String(i.price), image: i.image || '' }); }}>Edit</button>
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