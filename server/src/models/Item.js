import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', required: true, index: true },
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    available: { type: Boolean, default: true },
    image: String,
    category: { type: String, default: '' },
},
  { timestamps: true }
);

export default mongoose.model('Item', itemSchema);