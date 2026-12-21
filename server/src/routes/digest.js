import { Router } from 'express';
import nodemailer from 'nodemailer';
import Order from '../models/order.js';
import Seller from '../models/Seller.js';

const router = Router();
const colombo = (ms) => new Date(Date.now() + 5.5 * 3600e3 + ms).toISOString().slice(0, 10);

async function send(to, subject, text) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) { console.log(`DIGEST for ${to}\n${text}\n`); return; }
  const t = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  await t.sendMail({ from: `OrderPal <${process.env.SMTP_USER}>`, to, subject, text });
}

router.get('/run', async (req, res) => {
  if (!process.env.CRON_KEY || req.query.key !== process.env.CRON_KEY) return res.status(401).json({ error: 'Unauthorized' });
  const today = colombo(0);
  const tomorrow = colombo(864e5);
  const sellers = await Seller.find({}).select('email name businessName');
  let sent = 0;

  for (const s of sellers) {
    if (!s.email) continue;
    const orders = await Order.find({
      seller: s._id,
      status: { $ne: 'cancelled' },
      $or: [
        { status: { $ne: 'delivered' }, pickupDate: { $lte: new Date(tomorrow + 'T23:59:59Z') } },
        { status: 'delivered', paymentStatus: 'unpaid' },
      ],
    });
    const groups = { Overdue: [], 'Due today': [], 'Due tomorrow': [], Unpaid: [] };
    for (const o of orders) {
      const d = o.pickupDate.toISOString().slice(0, 10);
      const line = `- ${o.customerName}: ${o.lines.map((l) => `${l.quantity} x ${l.name}`).join(', ')} (${d})`;
      if (o.status === 'delivered') groups.Unpaid.push(line);
      else if (d < today) groups.Overdue.push(line);
      else if (d === today) groups['Due today'].push(line);
      else if (d === tomorrow && o.status === 'new') groups['Due tomorrow'].push(line);
    }
    const body = Object.entries(groups).filter(([, l]) => l.length).map(([k, l]) => `${k.toUpperCase()}\n${l.join('\n')}`);
    if (!body.length) continue;
    const text = `Hi ${s.name || ''}, here is what needs attention (${today}):\n\n${body.join('\n\n')}\n\nOpen OrderPal: ${process.env.CLIENT_URL || 'http://localhost:5173'}`;
    await send(s.email, 'OrderPal: orders that need attention today', text);
    sent++;
  }
  res.json({ sellers: sellers.length, sent });
});

export default router;