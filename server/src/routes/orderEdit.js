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

export default router;