import { Router } from 'express';
import mongoose from 'mongoose';
import Order from '../models/order.js';
import Seller from '../models/Seller.js';
import requireAuth from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const money = (n) => 'Rs. ' + n.toLocaleString('en-US');
const wa = (p) => { const d = String(p).replace(/\D/g, ''); return d.startsWith('0') ? '94' + d.slice(1) : d; };

router.get('/:id/message', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const [o, s] = await Promise.all([
    Order.findOne({ _id: req.params.id, seller: req.sellerId }),
    Seller.findById(req.sellerId),
  ]);
  if (!o) return res.status(404).json({ error: 'Not found' });

  const type = req.query.type;
  const intro =
    type === 'payment' ? `a friendly reminder that ${money(o.total)} is pending for your order.`
    : type === 'ready' ? 'your order is ready!'
    : 'thank you for your order!';

  const parts = [
    `Hi ${o.customerName}, ${intro}`,
    ['Order:', ...o.lines.map((l) => `${l.quantity} x ${l.name}`)].join('\n'),
    `Total: ${money(o.total)}\nDate: ${o.pickupDate.toISOString().slice(0, 10)}`,
  ];
  if (req.query.pay === '1' && s.paymentDetails) parts.push(`Payment: ${s.paymentDetails}`);
  if (req.query.loc === '1') {
    const loc = [s.pickupLocation && `Location: ${s.pickupLocation}`, s.mapsLink && `Map: ${s.mapsLink}`].filter(Boolean);
    if (loc.length) parts.push(loc.join('\n'));
  }
  parts.push(`Thank you!${s.businessName ? ' - ' + s.businessName : ''}`);

  const text = parts.join('\n\n');
  res.json({ text, link: `https://wa.me/${wa(o.phone)}?text=${encodeURIComponent(text)}` });
});

export default router;