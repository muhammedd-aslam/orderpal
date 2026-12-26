import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Item from '../models/Item.js';
import requireAuth from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

const itemSchema = z.object({
  name: z.string().trim().min(1),
  price: z.number().min(0),
  available: z.boolean().optional(),
  image: z.string().max(200000).regex(/^(data:image\/(jpeg|png|webp);base64,|$)/).optional(),
  category: z.string().trim().max(40).optional(),
});

router.get('/', async (req, res) => {
  res.json(await Item.find({ seller: req.sellerId }).sort('name'));
});

router.post('/', async (req, res) => {
  const parsed = itemSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });
  const item = await Item.create({ ...parsed.data, seller: req.sellerId });
  res.status(201).json(item);
});

router.put('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const parsed = itemSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });
  const item = await Item.findOneAndUpdate(
    { _id: req.params.id, seller: req.sellerId },
    parsed.data,
    { new: true }
  );
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
});

router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: 'Not found' });
  const item = await Item.findOneAndDelete({ _id: req.params.id, seller: req.sellerId });
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.status(204).end();
});

export default router;