import mongoose from 'mongoose';
import { BOOKING_STATUSES, PAKISTAN_AREAS, SERVICE_CATEGORIES } from '../utils/constants.js';

const statusHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      required: true,
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    changedByRole: {
      type: String,
      enum: ['customer', 'provider', 'admin'],
      required: true,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 250,
      default: '',
    },
    timestamp: {
      type: Date,
      default: Date.now,
      immutable: true,
    },
  },
  { _id: true }
);

const bookingSchema = new mongoose.Schema(
  {
    trackingNumber: {
      type: String,
      required: true,
      unique: true,
      index: true,
      immutable: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    category: {
      type: String,
      enum: SERVICE_CATEGORIES,
      required: true,
      index: true,
    },
    area: {
      type: String,
      enum: PAKISTAN_AREAS,
      required: true,
      index: true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
      maxlength: 250,
    },
    scheduledDate: {
      type: String, // YYYY-MM-DD
      required: true,
      index: true,
    },
    timeSlot: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: 'Requested',
      index: true,
    },
    statusHistory: {
      type: [statusHistoryEntrySchema],
      default: [],
    },
    pricePkr: {
      type: Number,
      required: true,
      min: 0,
    },
    platformFeePkr: {
      type: Number,
      default: 150,
      min: 0,
    },
    totalPkr: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentStatus: {
      type: String,
      enum: ['Unpaid', 'Paid'],
      default: 'Unpaid',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    hasReview: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ provider: 1, scheduledDate: 1, timeSlot: 1 });
bookingSchema.index({ updatedAt: -1 });

bookingSchema.post('init', function trackOriginalHistory(doc) {
  doc._originalHistorySnapshot = (doc.statusHistory || []).map((entry) => ({
    status: entry.status,
    changedBy: String(entry.changedBy),
    changedByRole: entry.changedByRole,
    note: entry.note || '',
    timestamp: entry.timestamp ? new Date(entry.timestamp).getTime() : 0,
  }));
});

bookingSchema.pre('save', function enforceImmutableHistory(next) {
  if (!this.isNew && Array.isArray(this._originalHistorySnapshot)) {
    const prev = this._originalHistorySnapshot;
    const curr = this.statusHistory || [];
    if (curr.length < prev.length) {
      return next(new Error('Booking status history entries cannot be removed.'));
    }
    for (let i = 0; i < prev.length; i += 1) {
      const a = prev[i];
      const b = curr[i];
      const bTs = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      if (
        a.status !== b.status ||
        a.changedBy !== String(b.changedBy) ||
        a.changedByRole !== b.changedByRole ||
        a.note !== (b.note || '') ||
        a.timestamp !== bTs
      ) {
        return next(new Error('Existing booking status history entries are immutable and cannot be edited.'));
      }
    }
  }
  return next();
});

export const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);

