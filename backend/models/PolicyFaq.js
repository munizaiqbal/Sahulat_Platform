import mongoose from 'mongoose';

const policyFaqSchema = new mongoose.Schema(
  {
    question: { type: String, required: true, trim: true },
    questionUrdu: { type: String, trim: true, default: '' },
    answer: { type: String, required: true, trim: true },
    answerUrdu: { type: String, trim: true, default: '' },
    category: { type: String, default: 'General' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

export const PolicyFaq =
  mongoose.models.PolicyFaq || mongoose.model('PolicyFaq', policyFaqSchema);
export const Counter = mongoose.models.Counter || mongoose.model('Counter', counterSchema);
