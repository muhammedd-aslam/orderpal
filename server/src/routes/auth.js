import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import Seller from '../models/Seller.js';

const router = Router();

const email = z.string().trim().toLowerCase().email();
const registerSchema = z.object({
  name: z.string().trim().min(1),
  email,
  password: z.string().min(8),
});
const loginSchema = z.object({ email, password: z.string().min(1) });

const sign = (seller) =>
  jwt.sign({ id: seller._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

router.post('/register', async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });
  const { name, email, password } = parsed.data;

  if (await Seller.findOne({ email }))
    return res.status(409).json({ error: 'Email already registered' });

  const passwordHash = await bcrypt.hash(password, 10);
  const seller = await Seller.create({ name, email, passwordHash });
  res.status(201).json({ token: sign(seller), seller: { id: seller._id, name, email } });
});

router.post('/login', async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });
  const { email, password } = parsed.data;

  const seller = await Seller.findOne({ email });
  const ok = seller && (await bcrypt.compare(password, seller.passwordHash));
  if (!ok) return res.status(401).json({ error: 'Wrong email or password' });

  res.json({ token: sign(seller), seller: { id: seller._id, name: seller.name, email } });
});

export default router;