import mongoose from 'mongoose';

const lineSchema = new mongoose.Schema(
  {
    item: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true },
    name: String,
    price: Number,
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: 'Seller', required: true, index: true },
    customerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    lines: { type: [lineSchema], validate: (v) => v.length > 0 },
    total: { type: Number, required: true },
    pickupDate: { type: Date, required: true },
    fulfilment: { type: String, enum: ['pickup', 'pickme_flash', 'uber_parcel'], default: 'pickup' },
    address: { type: String, trim: true },
    notes: { type: String, trim: true },
    status: { type: String, enum: ['new', 'confirmed', 'ready', 'delivered', 'cancelled'], default: 'new' },
    paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
    flagged: { type: Boolean, default: false },
    flagReason: { type: String },

    },
  { timestamps: true }
);

export default mongoose.model('Order', orderSchema);