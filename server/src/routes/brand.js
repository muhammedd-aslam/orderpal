import { Router } from 'express';
import Seller from '../models/Seller.js';
import requireAuth from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

router.get('/', async (req, res) => {
  const s = await Seller.findById(req.sellerId).select('accent avatar businessName name pickupLocation paymentDetails mapsLink');
  res.json({
    accent: s?.accent || null, avatar: s?.avatar || null, businessName: s?.businessName || '', name: s?.name || '',
    pickupLocation: s?.pickupLocation || '', paymentDetails: s?.paymentDetails || '', mapsLink: s?.mapsLink || '',
  });
});

router.put('/', async (req, res) => {
  const set = {};
  const { accent, avatar, mapsLink } = req.body;
  if (accent !== undefined) {
    if (!/^#[0-9a-fA-F]{6}$/.test(String(accent))) return res.status(400).json({ error: 'Invalid colour' });
    set.accent = accent;
  }
  if (avatar !== undefined) {
    const a = String(avatar);
    if (a !== '' && !/^data:image\/(jpeg|png|webp);base64,/.test(a)) return res.status(400).json({ error: 'Invalid image' });
    if (a.length > 300000) return res.status(400).json({ error: 'Image too large' });
    set.avatar = a;
  }
  if (mapsLink !== undefined) {
    const m = String(mapsLink).trim();
    if (m !== '' && !/^https:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|(www\.|maps\.)?google\.com\/maps)/i.test(m))
      return res.status(400).json({ error: 'Use a Google Maps share link' });
    set.mapsLink = m;
  }
  await Seller.updateOne({ _id: req.sellerId }, set);
  res.json({ ok: true });
});

export default router;