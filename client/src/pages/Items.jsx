import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../Icons';
import { resizeImage } from '../imageUtils';

const money = (n) => 'Rs. ' + n.toLocaleString('en-US');
const byName = (a, b) => a.name.localeCompare(b.name);
const EMPTY = { name: '', price: '', category: '', image: '' };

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
  const [form, setForm] = useState(EMPTY);
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState(null);
  const [edit, setEdit] = useState(EMPTY);
  const [openId, setOpenId] = useState(null);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const [stock, setStock] = useState('all');
  const [sort, setSort] = useState('name');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/items').then((l) => setItems([...l].sort(byName))).catch((e) => setError(e.message));
  }, []);

  const cats = useMemo(() => [...new Set(items.map((i) => i.category).filter(Boolean))].sort(), [items]);
  const hasNone = items.some((i) => !i.category);

  const add = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const body = { name: form.name, price: Number(form.price) };
      if (form.image) body.image = form.image;
      if (form.category.trim()) body.category = form.category.trim();
      const item = await api('/items', { method: 'POST', body });
      setItems([...items, item].sort(byName));
      setForm({ ...EMPTY, category: form.category }); // keep the category to add many quickly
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
      setItems((prev) => prev.map((i) => (i._id === id ? item : i)).sort(byName));
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  };

  const saveEdit = async (id) => {
    const ok = await patch(id, { name: edit.name, price: Number(edit.price), category: edit.category.trim(), image: edit.image || '' });
    if (ok) setEditId(null);
  };

  const remove = async (id) => {
    if (!confirm('Delete this item?')) return;
    try {
      await api(`/items/${id}`, { method: 'DELETE' });
      setItems((prev) => prev.filter((i) => i._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  const shown = items
    .filter((i) => cat === 'all' || (cat === '__none' ? !i.category : i.category === cat))
    .filter((i) => stock === 'all' || (stock === 'out' ? i.available === false : i.available !== false))
    .filter((i) => i.name.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (sort === 'low' ? a.price - b.price : sort === 'high' ? b.price - a.price : byName(a, b)));

  // group under category headings when browsing everything A-Z
  const grouped = cat === 'all' && sort === 'name' && cats.length > 0;
  const groups = grouped
    ? [...cats, ''].map((c) => ({ label: c || 'Uncategorised', items: shown.filter((i) => (i.category || '') === c) })).filter((g) => g.items.length)
    : [{ label: null, items: shown }];

  const renderRow = (i) => {
    const on = i.available !== false;
    const isOpen = openId === i._id;
    if (editId === i._id) {
      return (
        <li key={i._id} className="it-item it-edit">
          <input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
          <input type="number" min="0" value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} />
          <input list="cats" placeholder="Category (optional)" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })} />
          <Photo value={edit.image} onChange={(image) => setEdit({ ...edit, image })} />
          <div className="row">
            <button onClick={() => saveEdit(i._id)}>Save</button>
            <button className="ghost" onClick={() => setEditId(null)}>Cancel</button>
          </div>
        </li>
      );
    }
    return (
      <li key={i._id} className="it-item">
        <div className={'it-row' + (on ? '' : ' it-out')} onClick={() => setOpenId(isOpen ? null : i._id)}>
          <div className="thumb">{i.image ? <img src={i.image} alt="" /> : <Icon name="items" />}</div>
          <div className="it-main">
            <strong>{i.name}</strong>
            <div className="muted">{money(i.price)}{!on && ' · Sold out'}</div>
          </div>
          <button
            type="button" aria-label={on ? 'In stock, tap to mark sold out' : 'Sold out, tap to put back in stock'} aria-pressed={on}
            className={'it-switch' + (on ? ' on' : '')}
            onClick={(e) => { e.stopPropagation(); patch(i._id, { available: !on }); }}
          />
        </div>
        {isOpen && (
          <div className="it-details">
            {i.category && <div className="muted">Category: {i.category}</div>}
            <div className="row">
              <button className="ghost" onClick={() => { setEditId(i._id); setEdit({ name: i.name, price: String(i.price), category: i.category || '', image: i.image || '' }); }}>Edit</button>
              <button className="ghost danger" onClick={() => remove(i._id)}>Delete</button>
            </div>
          </div>
        )}
      </li>
    );
  };

  return (
    <main className="page">
      <Link to="/" className="back">← Back</Link>
      <div className="row between">
        <h1>Items</h1>
        <button className="ghost" onClick={() => setAdding(!adding)}>{adding ? 'Close' : '+ Add item'}</button>
      </div>

      <datalist id="cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>

      {adding && (
        <form onSubmit={add} className="card">
          <input placeholder="Item name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input type="number" min="0" placeholder="Price (Rs.)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} required />
          <input list="cats" placeholder="Category (optional)" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          <Photo value={form.image} onChange={(image) => setForm({ ...form, image })} />
          <button disabled={busy}>{busy ? 'Saving...' : 'Add item'}</button>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      {items.length > 0 && (
        <div className="itbar">
          <input type="search" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} />
          {(cats.length > 0) && (
            <div className="tabs">
              <button className={cat === 'all' ? 'tab active' : 'tab'} onClick={() => setCat('all')}>All {items.length}</button>
              {cats.map((c) => (
                <button key={c} className={cat === c ? 'tab active' : 'tab'} onClick={() => setCat(c)}>
                  {c} {items.filter((i) => i.category === c).length}
                </button>
              ))}
              {hasNone && <button className={cat === '__none' ? 'tab active' : 'tab'} onClick={() => setCat('__none')}>Uncategorised</button>}
            </div>
          )}
          <div className="row between">
            <div className="seg">
              <button className={stock === 'all' ? 'on' : ''} onClick={() => setStock('all')}>All</button>
              <button className={stock === 'in' ? 'on' : ''} onClick={() => setStock('in')}>In stock</button>
              <button className={stock === 'out' ? 'on' : ''} onClick={() => setStock('out')}>Sold out</button>
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="it-sort" aria-label="Sort">
              <option value="name">A to Z</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
            </select>
          </div>
          <div className="muted">{shown.length} of {items.length} items</div>
        </div>
      )}

      {items.length === 0 && <p className="muted">No items yet. Tap "+ Add item" to start.</p>}
      {items.length > 0 && shown.length === 0 && <p className="muted">No items match.</p>}

      {groups.map((g) => (
        <section key={g.label || 'flat'}>
          {g.label && <h3 className="grp">{g.label} <span className="count">{g.items.length}</span></h3>}
          <ul className="it-list">{g.items.map(renderRow)}</ul>
        </section>
      ))}
    </main>
  );
}