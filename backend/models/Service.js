import mongoose from 'mongoose';
import { SERVICE_CATEGORIES, PAKISTAN_AREAS } from '../utils/constants.js';

const serviceSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    titleUrdu: {
      type: String,
      trim: true,
      default: '',
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      enum: SERVICE_CATEGORIES,
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    descriptionUrdu: {
      type: String,
      trim: true,
      default: '',
    },
    basePricePkr: {
      type: Number,
      required: true,
      min: 200,
    },
    durationMinutes: {
      type: Number,
      default: 90,
      min: 15,
    },
    areaCoverage: {
      type: [String],
      enum: PAKISTAN_AREAS,
      default: PAKISTAN_AREAS,
    },
    imagePath: {
      type: String,
      default: '/images/service-repair.jpg',
    },
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

serviceSchema.index({ title: 'text', description: 'text', category: 'text' });

export const Service = mongoose.models.Service || mongoose.model('Service', serviceSchema);
