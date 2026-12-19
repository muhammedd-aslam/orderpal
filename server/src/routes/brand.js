import { Router } from 'express';
import * as authMod from '../middleware/auth.js';
import Seller from '../models/Seller.js';

const requireAuth = authMod.requireAuth || authMod.default;
const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const s = await Seller.findById(req.sellerId).select('accent');
  res.json({ accent: s?.accent || null });
});

router.put('/', async (req, res) => {
  const accent = String(req.body.accent || '');
  if (!/^#[0-9a-fA-F]{6}$/.test(accent)) return res.status(400).json({ error: 'Invalid colour' });
  await Seller.updateOne({ _id: req.sellerId }, { accent });
  res.json({ accent });
});

export default router;