import mongoose from 'mongoose';

const sellerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    businessName: { type: String, trim: true, default: '' },
    pickupLocation: { type: String, trim: true, default: '' },
    paymentDetails: { type: String, trim: true, default: '' },
    resetTokenHash: String,
    resetExpires: Date,
    avatar: String,
    mapsLink: String,
    accent: String
  },
  { timestamps: true }
);

export default mongoose.model('Seller', sellerSchema);