import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import requireAuth from './middleware/auth.js';
import Seller from './models/Seller.js';
import itemRoutes from './routes/items.js';
import orderRoutes from './routes/orders.js'; 
import windowRoutes from './routes/windows.js';
import settingsRoutes from './routes/settings.js';
import passwordRoutes from './routes/password.js';
import brandRoutes from './routes/brand.js';
import orderEditRoutes from './routes/orderEdit.js';
import messageRoutes from './routes/messages.js';
import digestRoutes from './routes/digest.js';

const app = express();
app.use(cors());
app.use(express.json({limit: '1mb'}));
app.use('/api/auth', authRoutes);
app.use('/api/digest', digestRoutes);
app.use('/api/orders', orderEditRoutes);
app.use('/api/orders', messageRoutes);
app.use('/api/brand', brandRoutes);
app.use('/api/auth', passwordRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/items', itemRoutes);
app.use('/api/windows', windowRoutes);
app.use('/api/settings', settingsRoutes);

app.get('/api/me', requireAuth, async (req, res) => {
  const seller = await Seller.findById(req.sellerId).select('-passwordHash');
  res.json(seller);
});
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'OrderPal' });
});

const port = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(port, () => console.log(`Server running on port ${port}`));
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });