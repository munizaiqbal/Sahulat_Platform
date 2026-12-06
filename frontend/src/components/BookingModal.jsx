import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { X, Calendar, MapPin, ShieldCheck, Star, AlertCircle } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

const PAKISTAN_AREAS = [
  'Gulshan-e-Iqbal',
  'Clifton',
  'DHA Phase 6',
  'PECHS',
  'Bahadurabad',
  'North Nazimabad',
  'Model Town',
  'Bahria Town',
];

const PLATFORM_FEE_PKR = 150;

export default function BookingModal({ service, onClose, onBooked }) {
  const { user, isAuthenticated } = useAuth();
  const dialogRef = useRef(null);

  const tomorrowIso = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [providers, setProviders] = useState([]);
  const [loadingProviders, setLoadingProviders] = useState(true);
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [area, setArea] = useState(user?.area || 'Gulshan-e-Iqbal');
  const [address, setAddress] = useState('');
  const [scheduledDate, setScheduledDate] = useState(tomorrowIso);
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [timeSlot, setTimeSlot] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    dialogRef.current?.focus();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ctx;
    if (!reduced && dialogRef.current) {
      ctx = gsap.context(() => {
        gsap.from(dialogRef.current, {
          y: 16,
          scale: 0.97,
          opacity: 0,
          duration: 0.25,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
      });
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('keydown', handleKey);
      ctx?.revert();
    };
  }, [onClose]);

  useEffect(() => {
    let active = true;
    async function loadDetail() {
      setLoadingProviders(true);
      try {
        const res = await apiRequest(`/services/${service._id}`);
        if (!active) return;
        setProviders(res.providers || []);
        if (res.providers?.length > 0) {
          setSelectedProviderId(res.providers[0].user._id);
        }
      } catch (err) {
        if (active) setError(err.message || 'Unable to load verified providers.');
      } finally {
        if (active) setLoadingProviders(false);
      }
    }
    loadDetail();
    return () => {
      active = false;
    };
  }, [service._id]);

  useEffect(() => {
    if (!selectedProviderId || !scheduledDate) return;
    let active = true;
    async function loadSlots() {
      setLoadingSlots(true);
      setTimeSlot('');
      try {
        const res = await apiRequest(
          `/providers/${selectedProviderId}/slots?date=${encodeURIComponent(scheduledDate)}`
        );
        if (!active) return;
        setSlots(res.slots || []);
        const firstOpen = (res.slots || []).find((s) => s.available);
        if (firstOpen) setTimeSlot(firstOpen.slot);
      } catch {
        if (active) setSlots([]);
      } finally {
        if (active) setLoadingSlots(false);
      }
    }
    loadSlots();
    return () => {
      active = false;
    };
  }, [selectedProviderId, scheduledDate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isAuthenticated || user?.role !== 'customer') {
      setError('Please sign in with a Customer account to confirm a booking.');
      return;
    }
    if (!selectedProviderId) {
      setError('Please select a verified provider.');
      return;
    }
    if (!timeSlot) {
      setError('Please select an available time slot.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/bookings', {
        method: 'POST',
        body: {
          serviceId: service._id,
          providerId: selectedProviderId,
          area,
          address,
          scheduledDate,
          timeSlot,
          notes,
        },
      });
      onBooked(res.booking);
    } catch (err) {
      setError(err.message || 'Could not create booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const totalPkr = service.basePricePkr + PLATFORM_FEE_PKR;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl w-full max-w-2xl p-6 shadow-xl my-8"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <p className="text-xs font-medium text-[var(--brand-accent)]">{service.category}</p>
            <h2
              id="booking-modal-title"
              className="font-display text-xl font-bold text-[var(--text-primary)] mt-0.5"
            >
              Book {service.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="Close booking dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-lg border border-[var(--state-error)]/30 bg-[var(--state-error)]/10 text-sm text-[var(--state-error)]"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Verified Provider selection */}
          <div>
            <label className="block text-sm font-semibold text-[var(--text-primary)] mb-2">
              1. Select a Verified Provider
            </label>
            {loadingProviders ? (
              <p className="text-sm text-[var(--text-secondary)]">Loading verified providers...</p>
            ) : providers.length === 0 ? (
              <p className="text-sm text-[var(--state-warning)]">
                No verified providers are currently available for this category.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {providers.map((p) => {
                  const selected = selectedProviderId === p.user._id;
                  return (
                    <button
                      type="button"
                      key={p._id}
                      onClick={() => setSelectedProviderId(p.user._id)}
                      className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                        selected
                          ? 'border-[var(--brand-accent)] bg-[var(--brand-soft)]'
                          : 'border-[var(--border-subtle)] hover:border-[var(--brand-accent)]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-[var(--text-primary)]">
                          {p.user.name}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--state-success)]">
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          Verified
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-1">
                        {p.headline}
                      </p>
                      <div className="mt-2 flex items-center gap-2 text-xs text-[var(--text-secondary)] tabular-nums">
                        <span className="inline-flex items-center gap-1 text-[var(--text-primary)] font-medium">
                          <Star
                            className="w-3.5 h-3.5 text-[var(--state-warning)]"
                            aria-hidden="true"
                          />
                          {p.averageRating ? p.averageRating.toFixed(1) : 'New'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{p.completedJobsCount || 0} jobs done</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Date and Conflict-checked Time Slot */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="booking-date"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
              >
                <Calendar
                  className="w-4 h-4 inline mr-1.5 text-[var(--brand-accent)]"
                  aria-hidden="true"
                />
                2. Preferred Date
              </label>
              <input
                id="booking-date"
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="booking-area"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
              >
                <MapPin
                  className="w-4 h-4 inline mr-1.5 text-[var(--brand-accent)]"
                  aria-hidden="true"
                />
                3. Neighborhood Area
              </label>
              <select
                id="booking-area"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              >
                {PAKISTAN_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className="block text-sm font-semibold text-[var(--text-primary)] mb-2">
              4. Available Time Slots (conflicts prevented)
            </span>
            {loadingSlots ? (
              <p className="text-xs text-[var(--text-secondary)]">Checking provider calendar...</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {slots.map((s) => (
                  <button
                    type="button"
                    key={s.slot}
                    disabled={!s.available}
                    onClick={() => setTimeSlot(s.slot)}
                    className={`py-2 px-2.5 text-xs font-mono-tabular rounded-lg border transition-colors ${
                      !s.available
                        ? 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]/50 line-through cursor-not-allowed'
                        : timeSlot === s.slot
                          ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] font-semibold cursor-pointer'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--brand-accent)] cursor-pointer'
                    }`}
                  >
                    {s.slot}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label
              htmlFor="booking-address"
              className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
            >
              5. House / Street Address
            </label>
            <input
              id="booking-address"
              type="text"
              required
              minLength={6}
              maxLength={250}
              placeholder="e.g. House 24-A, Street 5, Block 13-D"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="booking-notes"
              className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Notes for Provider (optional)
            </label>
            <textarea
              id="booking-notes"
              rows={2}
              maxLength={400}
              placeholder="Floor, gate instructions, or appliance model..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            />
          </div>

          <div className="bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm space-y-0.5 tabular-nums">
              <div className="text-[var(--text-secondary)]">
                Service PKR {service.basePricePkr.toLocaleString()} + Platform Fee PKR{' '}
                {PLATFORM_FEE_PKR}
              </div>
              <div className="font-display text-lg font-bold text-[var(--text-primary)]">
                Total: PKR {totalPkr.toLocaleString()}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || providers.length === 0}
                className="px-5 py-2.5 text-sm font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                {submitting ? 'Confirming...' : 'Confirm Booking'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
