import mongoose from 'mongoose';
import { SERVICE_CATEGORIES, PAKISTAN_AREAS, DEFAULT_TIME_SLOTS } from '../utils/constants.js';

const providerDocumentSchema = new mongoose.Schema(
  {
    docType: {
      type: String,
      enum: ['CNIC', 'Certificate', 'License'],
      required: true,
    },
    publicId: {
      type: String,
      required: true,
    },
    secureUrl: {
      type: String,
      required: true,
    },
    resourceType: {
      type: String,
      enum: ['image', 'raw'],
      default: 'image',
    },
    format: {
      type: String,
      default: 'jpg',
    },
    bytes: {
      type: Number,
      default: 0,
    },
    originalName: {
      type: String,
      default: 'document',
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const availabilityDaySchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true, // YYYY-MM-DD
    },
    slots: {
      type: [String],
      default: DEFAULT_TIME_SLOTS,
    },
  },
  { _id: false }
);

const providerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    headline: {
      type: String,
      trim: true,
      maxlength: 120,
      default: 'Home & Household Specialist',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    categories: {
      type: [String],
      enum: SERVICE_CATEGORIES,
      default: ['Home Services'],
    },
    serviceAreas: {
      type: [String],
      enum: PAKISTAN_AREAS,
      default: ['Gulshan-e-Iqbal', 'PECHS'],
    },
    verificationStatus: {
      type: String,
      enum: ['Unverified', 'Pending', 'Verified', 'Rejected'],
      default: 'Unverified',
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    documents: {
      type: [providerDocumentSchema],
      default: [],
    },
    defaultSlots: {
      type: [String],
      default: DEFAULT_TIME_SLOTS,
    },
    availabilityCalendar: {
      type: [availabilityDaySchema],
      default: [],
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    completedJobsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

export const ProviderProfile =
  mongoose.models.ProviderProfile ||
  mongoose.model('ProviderProfile', providerProfileSchema);
