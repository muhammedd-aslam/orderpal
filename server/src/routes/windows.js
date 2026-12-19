import { Router } from 'express';
import { z } from 'zod';
import Window from '../models/Window.js';
import requireAuth from '../middleware/auth.js';
import mongoose from 'mongoose';

const router = Router();
router.use(requireAuth);

const schema = z.object({
  pickupDate: z.string().date(),
  closesAt: z.string().datetime(),
  maxOrders: z.number().int().min(1).optional(),
});

router.put('/', async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });
  const d = parsed.data;
  const win = await Window.findOneAndUpdate(
    { seller: req.sellerId, pickupDate: new Date(d.pickupDate) },
    { closesAt: new Date(d.closesAt), maxOrders: d.maxOrders },
    { new: true, upsert: true }
  );
  res.json(win);
});

router.get('/', async (req, res) => {
  res.json(await Window.find({ seller: req.sellerId }).sort('pickupDate'));
});

router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const w = await Window.findOneAndDelete({ _id: req.params.id, seller: req.sellerId });
  if (!w) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

export default router;