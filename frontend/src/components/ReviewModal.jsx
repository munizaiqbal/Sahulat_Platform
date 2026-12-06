import { useState } from 'react';
import { Star, X } from 'lucide-react';
import { apiRequest } from '../services/api.js';

export default function ReviewModal({ booking, onClose, onSubmitted }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest('/reviews', {
        method: 'POST',
        body: {
          bookingId: booking._id,
          rating,
          comment,
        },
      });
      onSubmitted(res.review);
    } catch (err) {
      setError(err.message || 'Could not submit review.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
    >
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl w-full max-w-md p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <p className="font-mono-tabular text-xs text-[var(--brand-accent)]">
              {booking.trackingNumber}
            </p>
            <h2
              id="review-modal-title"
              className="font-display text-lg font-bold text-[var(--text-primary)]"
            >
              Rate Your Service
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="Close review modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <p className="text-sm text-[var(--state-error)]" role="alert">
              {error}
            </p>
          )}

          <div>
            <span className="block text-sm font-semibold text-[var(--text-primary)] mb-2">
              Rating
            </span>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((num) => (
                <button
                  type="button"
                  key={num}
                  onClick={() => setRating(num)}
                  className={`p-2 rounded-lg border cursor-pointer ${
                    rating >= num
                      ? 'border-[var(--state-warning)]/40 bg-[var(--state-warning)]/10 text-[var(--state-warning)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                  aria-label={`${num} stars`}
                >
                  <Star className="w-5 h-5" fill={rating >= num ? 'currentColor' : 'none'} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="review-comment"
              className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Feedback (optional)
            </label>
            <textarea
              id="review-comment"
              rows={3}
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share punctuality, quality of work, and cleanliness..."
              className="w-full px-3.5 py-2 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            />
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border-subtle)] rounded-lg hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
