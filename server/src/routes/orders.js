import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Order from '../models/order.js';
import Item from '../models/Item.js';
import requireAuth from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const createSchema = z
  .object({
    customerName: z.string().trim().min(1),
    phone: z.string().trim().min(7),
    lines: z.array(z.object({ item: z.string(), quantity: z.number().int().min(1) })).min(1),
    pickupDate: z.string().date(),
    fulfilment: z.enum(['pickup', 'pickme_flash', 'uber_parcel']).default('pickup'),
    address: z.string().trim().optional(),
    notes: z.string().trim().optional(),
  })
  .refine((d) => d.fulfilment === 'pickup' || (d.address && d.address.length > 0), {
    message: 'Address required for delivery',
    path: ['address'],
  });

const updateSchema = z.object({
  status: z.enum(['new', 'confirmed', 'ready', 'delivered', 'cancelled']).optional(),
  paymentStatus: z.enum(['unpaid', 'paid']).optional(),
  notes: z.string().trim().optional(),
});

router.post('/', async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input', details: parsed.error.issues });
  const d = parsed.data;

  if (!d.lines.every((l) => mongoose.isValidObjectId(l.item)))
    return res.status(400).json({ error: 'Invalid item' });

  const items = await Item.find({ _id: { $in: d.lines.map((l) => l.item) }, seller: req.sellerId });
  const byId = new Map(items.map((i) => [String(i._id), i]));
  const lines = [];
  for (const l of d.lines) {
    const item = byId.get(l.item);
    if (!item) return res.status(400).json({ error: 'Item not found' });
    lines.push({ item: item._id, name: item.name, price: item.price, quantity: l.quantity });
  }
  const total = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);

  const order = await Order.create({
    ...d,
    lines,
    total,
    pickupDate: new Date(d.pickupDate),
    address: d.fulfilment === 'pickup' ? undefined : d.address,
    seller: req.sellerId,
  });
  res.status(201).json(order);
});

router.get('/', async (req, res) => {
  const filter = { seller: req.sellerId };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.payment) filter.paymentStatus = req.query.payment;
  if (req.query.date) filter.pickupDate = new Date(req.query.date);
  res.json(await Order.find(filter).sort('pickupDate'));
});

router.put('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, seller: req.sellerId },
    parsed.data,
    { new: true }
  );
  if (!order) return res.status(404).json({ error: 'Not found' });
  res.json(order);
});

export default router;