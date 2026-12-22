import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Order from '../models/order.js';
import Item from '../models/Item.js';
import requireAuth from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const schema = z.object({
  customerName: z.string().trim().min(1),
  phone: z.string().trim().min(5),
  pickupDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  fulfilment: z.enum(['pickup', 'pickme_flash', 'uber_parcel']),
  address: z.string().trim().optional(),
  notes: z.string().optional(),
  lines: z.array(z.object({ item: z.string(), quantity: z.number().int().min(1) })).min(1),
});

router.put('/:id/edit', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const p = schema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid input' });
  const d = p.data;
  if (d.fulfilment !== 'pickup' && !d.address) return res.status(400).json({ error: 'Address is required for delivery' });

  const order = await Order.findOne({ _id: req.params.id, seller: req.sellerId });
  if (!order) return res.status(404).json({ error: 'Not found' });

  const ids = d.lines.map((l) => l.item).filter((x) => mongoose.isValidObjectId(x));
  const items = await Item.find({ _id: { $in: ids }, seller: req.sellerId });
  const lines = [];
  for (const l of d.lines) {
    const old = order.lines.find((x) => String(x.item) === l.item);
    const src = old || items.find((x) => String(x._id) === l.item); // existing lines keep their quoted price
    if (!src) return res.status(400).json({ error: 'Unknown item' });
    lines.push({ item: l.item, name: src.name, price: src.price, quantity: l.quantity });
  }

  order.set({
    customerName: d.customerName,
    phone: d.phone,
    fulfilment: d.fulfilment,
    address: d.fulfilment === 'pickup' ? '' : d.address,
    notes: d.notes ?? '',
    pickupDate: new Date(d.pickupDate + 'T00:00:00.000Z'),
    lines,
    total: lines.reduce((s, l) => s + l.price * l.quantity, 0),
  });
  await order.save();
  res.json(order);
});

const ymd = (ms = 0) => new Date(Date.now() + 5.5 * 3600e3 + ms).toISOString().slice(0, 10);

const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

function separatorDate(sep) {
  const s = String(sep || '').trim().toLowerCase();
  if (!s) return null;
  if (s === 'today') return ymd();
  if (s === 'yesterday') return addDays(ymd(), -1);
  const wd = WEEKDAYS.indexOf(s);
  if (wd >= 0) {
    for (let n = 1; n <= 7; n++) {
      const d = addDays(ymd(), -n);
      if (new Date(d + 'T00:00:00Z').getUTCDay() === wd) return d;
    }
  }
  const t = Date.parse(String(sep) + ' UTC');
  return Number.isNaN(t) ? null : new Date(t).toISOString().slice(0, 10);
}
router.post('/scan', async (req, res) => {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: 'AI is not set up on the server (GEMINI_API_KEY missing)' });
  const m = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(String(req.body.image || ''));
  if (!m) return res.status(400).json({ error: 'Send a JPG, PNG or WebP image' });

  const items = await Item.find({ seller: req.sellerId, available: { $ne: false } }).select('name price image');
  const list = items.map((i) => `${i._id}: ${i.name} (Rs. ${i.price})`).join('\n') || '(no items)';
  const day = new Date(Date.now() + 5.5 * 3600e3).toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });

  const prompt = `You read a screenshot of a WhatsApp chat between a home-business seller and a customer in Sri Lanka and extract the order the customer is placing.
Green bubbles on the right are the seller. Grey or white bubbles on the left are the customer.
The FIRST image is the chat. Any later images are photos of the seller's items, each labelled with its id.

How these chats look:
- Informal: typos, Singlish, Sinhala, Tamil or Arabic phrases (Insha Allah, Jazakallah, "gedara ne?"), short forms (pcs, bxs, tk = take, gt = get, 2mr / 2moro / 2marrow = tomorrow). Work out the intent.
- Ignore small talk, greetings, stickers, missed calls and unrelated topics. The order is usually near the bottom.
- The FINAL agreement wins. If the seller says it is sold out and offers tomorrow and the customer agrees, use tomorrow. If a quantity is changed or a message is marked Edited, use the latest version.
- Quantities can be pieces or boxes ("make 40" and "2 boxes" can be the same when a box holds 20). Use the seller's selling unit (usually boxes) when the chat makes the box size clear. Otherwise add "Quantity unit unclear (pieces or boxes)" to "unsure".
- Customers often reply to the seller's status (a small quoted picture labelled "You - Status") or mention only a price ("10 pcs 750"). Match the item by comparing that picture with the item photos and by price. Only choose an item when reasonably sure.
- Words like "send", "pickme", "no pickup", "address?" mean delivery: use "pickme_flash" unless Uber is named. "Pick up?" or "collect" means pickup. Put times ("before 8pm", "around 10.30", "tonight", "asar"), cash on delivery and similar details in notes.
- The contact name at the top is the customer. If it is cut off with "...", use the full name from a quoted reply when you can.

Dates: do NOT work out dates yourself. Return:
- "separator": the exact text of the date divider (the grey pill, such as "Today", "Yesterday", "Monday", "March 30, 2026" or "27 November 2026") that sits ABOVE the message where the customer says when they want the order. Use null if no divider is visible above it.
- "when": {"date": "YYYY-MM-DD" only if a full calendar date is written in the chat, otherwise null, "offsetDays": the number of days after the day that message was sent (today or tonight = 0, tomorrow = 1, day after tomorrow = 2), otherwise null}.
For reference, the real current date is ${ymd()} (${day}).

The seller's items (id: name (price)):
${list}

Reply with JSON only:
{"customerName": string|null, "phone": string|null, "separator": string|null, "when": {"date": string|null, "offsetDays": number|null}, "fulfilment": "pickup"|"pickme_flash"|"uber_parcel"|null, "address": string|null, "notes": string|null, "lines": [{"item": "<id from the list, or null>", "name": "<what the customer asked for>", "quantity": number|null}], "unsure": [string]}
Rules: phone only if a number is visible. notes is one short line (what they asked, delivery time, payment). "unsure" lists everything the seller must confirm (quantity, address, which item). Use null when unknown. Never invent details.`;

  const parts = [{ text: prompt }, { inline_data: { mime_type: `image/${m[1]}`, data: m[2] } }];
  let shown = 0;
  for (const i of items) {
    const p = /^data:image\/(jpeg|png|webp);base64,(.+)$/.exec(i.image || '');
    if (p && shown < 8) {
      parts.push({ text: `Photo of item ${i._id}:` }, { inline_data: { mime_type: `image/${p[1]}`, data: p[2] } });
      shown++;
    }
  }

  let text;
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite'}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0 } }),
    });
    const j = await r.json();
    if (!r.ok) return res.status(502).json({ error: j.error?.message || 'AI request failed' });
    text = j.candidates?.[0]?.content?.parts?.[0]?.text;
  } catch {
    return res.status(502).json({ error: 'Could not reach the AI service' });
  }

  let out;
  try { out = JSON.parse(text); } catch { return res.status(502).json({ error: 'Could not read that screenshot. Try a clearer one.' }); }

  const ids = new Set(items.map((i) => String(i._id)));
  const lines = [];
  const unmatched = [];
  const unsure = (Array.isArray(out.unsure) ? out.unsure : []).map((u) => String(u).slice(0, 80)).slice(0, 5);
  for (const l of Array.isArray(out.lines) ? out.lines : []) {
    const id = l.item ? String(l.item) : '';
    if (ids.has(id)) {
      let q = Math.round(Number(l.quantity));
      if (!(q >= 1)) { q = 1; unsure.push('Quantity not stated, set to 1. Please check'); }
      const ex = lines.find((x) => x.item === id);
      if (ex) ex.quantity += q; else lines.push({ item: id, quantity: q });
    } else if (l.name) unmatched.push(String(l.name).slice(0, 40));
  }

  const str = (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 200) : null);
  const fields = {};
  if (str(out.customerName)) fields.customerName = str(out.customerName);
  const phone = str(out.phone)?.replace(/[^\d+]/g, '');
  if (phone) fields.phone = phone;
  if (['pickup', 'pickme_flash', 'uber_parcel'].includes(out.fulfilment)) fields.fulfilment = out.fulfilment;
  if (str(out.address)) fields.address = str(out.address);
  if (str(out.notes)) fields.notes = str(out.notes);

  // the server does the date maths, counted from the day the message was sent
  const w = out.when || {};
  let date = /^\d{4}-\d{2}-\d{2}$/.test(w.date || '') ? w.date : null;
  if (!date && Number.isInteger(w.offsetDays)) {
    const base = separatorDate(out.separator);
    if (!base) unsure.push('Chat date not visible, assumed today. Check the date');
    date = addDays(base || ymd(), w.offsetDays);
  }
  if (date && date < ymd()) {
    unsure.push(`The chat points to ${date}, which has passed. Choose the date yourself`);
    date = null;
  }
  if (date) fields.pickupDate = date;

  res.json({ fields, lines, unmatched, unsure: [...new Set(unsure)] });
});
export default router;