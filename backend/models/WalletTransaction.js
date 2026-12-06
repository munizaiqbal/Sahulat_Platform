import mongoose from 'mongoose';

const walletTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['Credit', 'Debit'],
      required: true,
    },
    amountPkr: {
      type: Number,
      required: true,
      min: 1,
    },
    method: {
      type: String,
      enum: ['JazzCash Sim', 'Easypaisa Sim', 'Bank Transfer Sim', 'Sahulat Wallet', 'Seed Credit'],
      required: true,
    },
    reference: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    balanceAfterPkr: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

export const WalletTransaction =
  mongoose.models.WalletTransaction ||
  mongoose.model('WalletTransaction', walletTransactionSchema);
