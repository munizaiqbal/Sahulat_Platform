import mongoose from 'mongoose';

const paymentSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      unique: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amountPkr: {
      type: Number,
      required: true,
      min: 1,
    },
    method: {
      type: String,
      enum: ['Sahulat Wallet'],
      default: 'Sahulat Wallet',
    },
    status: {
      type: String,
      enum: ['Paid'],
      default: 'Paid',
    },
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
    },
    transactionRef: {
      type: String,
      required: true,
      unique: true,
    },
    paidAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ customer: 1, idempotencyKey: 1 }, { unique: true });

export const Payment = mongoose.models.Payment || mongoose.model('Payment', paymentSchema);
