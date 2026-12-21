import { Router } from 'express';
import { z } from 'zod';
import Seller from '../models/Seller.js';
import requireAuth from '../middleware/auth.js';


const router = Router();
router.use(requireAuth);

const schema = z.object({
  businessName: z.string().trim().optional(),
  pickupLocation: z.string().trim().optional(),
  paymentDetails: z.string().trim().optional(),
});

router.put('/', async (req, res) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid input' });
  const seller = await Seller.findByIdAndUpdate(req.sellerId, parsed.data, { new: true }).select('-passwordHash');
  res.json(seller);
});

export default router;