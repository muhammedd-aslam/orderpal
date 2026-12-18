import mongoose from 'mongoose';

const windowSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', required: true, index: true },
    pickupDate: { type: Date, required: true },
    closesAt: { type: Date, required: true },
    maxOrders: { type: Number, min: 1 },
  },
  { timestamps: true }
);
windowSchema.index({ seller: 1, pickupDate: 1 }, { unique: true });

export default mongoose.model('Window', windowSchema);