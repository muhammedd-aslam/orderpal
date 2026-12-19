import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import Seller from '../models/Seller.js';

const PW_FIELD = 'passwordHash'; // must match the password field name in Seller.js
const router = Router();
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
const clean = (e) => String(e || '').toLowerCase().trim();

async function sendMail(to, link) {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) { console.log('RESET LINK (email not set up):', link); return; }
  const t = nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  await t.sendMail({
    from: `OrderPal <${process.env.SMTP_USER}>`, to, subject: 'Reset your OrderPal password',
    text: `Reset your password (valid for 30 minutes):\n${link}\n\nIf you didn't ask for this, ignore this email.`,
  });
}

router.post('/forgot', async (req, res) => {
  const seller = await Seller.findOne({ email: clean(req.body.email) });
  if (seller) {
    const token = crypto.randomBytes(32).toString('hex');
    seller.resetTokenHash = sha(token);
    seller.resetExpires = new Date(Date.now() + 30 * 60 * 1000);
    await seller.save();
    const link = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset?token=${token}&email=${encodeURIComponent(seller.email)}`;
    try { await sendMail(seller.email, link); } catch (e) { console.error('Email failed:', e.message); }
  }
  res.json({ ok: true }); // same answer either way, so nobody can check which emails exist
});

router.post('/reset', async (req, res) => {
  const { token, password } = req.body;
  if (typeof password !== 'string' || password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters' });
  const seller = await Seller.findOne({
    email: clean(req.body.email), resetTokenHash: sha(String(token || '')), resetExpires: { $gt: new Date() },
  });
  if (!seller) return res.status(400).json({ error: 'This link is invalid or has expired' });
  seller[PW_FIELD] = await bcrypt.hash(password, 10);
  seller.resetTokenHash = undefined;
  seller.resetExpires = undefined;
  await seller.save();
  res.json({ ok: true });
});

export default router;