import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Order from '../models/order.js';
import Item from '../models/Item.js';
import requireAuth from '../middleware/auth.js';
import Window from '../models/Window.js';
import Seller from '../models/Seller.js';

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
  flagged: z.boolean().optional(),
  flagReason: z.string().trim().optional(),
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

    const pickupDate = new Date(d.pickupDate);
  const win = await Window.findOne({ seller: req.sellerId, pickupDate });
  let flagReason;
  if (win) {
    const count = await Order.countDocuments({ seller: req.sellerId, pickupDate, status: { $ne: 'cancelled' } });
    if (new Date() > win.closesAt) flagReason = 'Past cutoff';
    else if (win.maxOrders && count >= win.maxOrders) flagReason = 'Over order limit';
  }

  const order = await Order.create({
    ...d,
    lines,
    total,
    pickupDate,
    address: d.fulfilment === 'pickup' ? undefined : d.address,
    seller: req.sellerId,
    flagged: Boolean(flagReason),
    flagReason,
  });
  res.status(201).json(order);
});

router.get('/', async (req, res) => {
  const filter = { seller: req.sellerId };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.payment) filter.paymentStatus = req.query.payment;
  if (req.query.date) filter.pickupDate = new Date(req.query.date);
  if (req.query.flagged) filter.flagged = true;
  if (req.query.upcoming) {
    const t = new Date();
    t.setUTCHours(0, 0, 0, 0);
    filter.pickupDate = { $gte: t };
    filter.status = { $nin: ['cancelled', 'delivered'] };
  }
  res.json(await Order.find(filter).sort('pickupDate'));
});

router.get('/summary', async (req, res) => {
  const day = 86400000;
  const from = req.query.from ? new Date(req.query.from) : new Date(Date.now() - 7 * day);
  const to = req.query.to ? new Date(req.query.to) : new Date(Date.now() + 7 * day);
  if (isNaN(from) || isNaN(to)) return res.status(400).json({ error: 'Invalid dates' });

  const rows = await Order.aggregate([
    {
      $match: {
        seller: new mongoose.Types.ObjectId(req.sellerId),
        status: { $ne: 'cancelled' },
        pickupDate: { $gte: from, $lte: to },
      },
    },
    { $group: { _id: '$paymentStatus', orders: { $sum: 1 }, amount: { $sum: '$total' } } },
  ]);
  const get = (k) => rows.find((r) => r._id === k) || { orders: 0, amount: 0 };
  res.json({
    from,
    to,
    orders: get('paid').orders + get('unpaid').orders,
    received: get('paid').amount,
    unpaid: get('unpaid').amount,
  });
});

const toWa = (phone) => {
  let p = phone.replace(/\D/g, '');
  if (p.startsWith('0')) p = '94' + p.slice(1);
  return p;
};
const fmt = (n) => 'Rs. ' + n.toLocaleString('en-US');

router.get('/:id/message', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const order = await Order.findOne({ _id: req.params.id, seller: req.sellerId });
  if (!order) return res.status(404).json({ error: 'Not found' });
  const seller = await Seller.findById(req.sellerId);

  const shop = seller.businessName || seller.name;
  const date = order.pickupDate.toISOString().slice(0, 10);
  const items = order.lines.map((l) => `${l.quantity} x ${l.name}`).join(', ');
  const courier = order.fulfilment === 'pickme_flash' ? 'PickMe Flash' : 'Uber Parcel';
  const how =
    order.fulfilment === 'pickup'
      ? `Pickup${seller.pickupLocation ? ' from ' + seller.pickupLocation : ''}`
      : `Delivery by ${courier} to ${order.address}`;

  const type = req.query.type || 'confirm';
  let text;
  if (type === 'confirm') {
    text = `Hi ${order.customerName}, your order is confirmed! ${items}. Total: ${fmt(order.total)}. ${how} on ${date}.`;
    if (order.paymentStatus === 'unpaid' && seller.paymentDetails) text += ` Payment: ${seller.paymentDetails}.`;
    text += ` Thank you! - ${shop}`;
  } else if (type === 'ready') {
    text = `Hi ${order.customerName}, your order (${items}) is ready! ${how}. - ${shop}`;
  } else if (type === 'payment') {
    text = `Hi ${order.customerName}, a friendly reminder that ${fmt(order.total)} is pending for your order (${items}) on ${date}.`;
    if (seller.paymentDetails) text += ` Payment: ${seller.paymentDetails}.`;
    text += ` Thank you! - ${shop}`;
  } else {
    return res.status(400).json({ error: 'Unknown message type' });
  }

  res.json({ text, link: `https://wa.me/${toWa(order.phone)}?text=${encodeURIComponent(text)}` });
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