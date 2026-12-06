import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Search, ShieldCheck, RefreshCw, MapPin, Calendar } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useSmartPolling } from '../hooks/useSmartPolling.js';
import StatusBadgeText from '../components/StatusBadgeText.jsx';

export default function TrackBookingPage() {
  const { trackingNumber: paramId } = useParams();
  const navigate = useNavigate();

  const [inputCode, setInputCode] = useState(paramId || '');
  const [activeCode, setActiveCode] = useState(paramId ? paramId.toUpperCase() : '');
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(Boolean(paramId));
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    if (paramId) {
      const upper = paramId.toUpperCase();
      setInputCode(upper);
      setActiveCode(upper);
    }
  }, [paramId]);

  const isTerminal = tracking?.status === 'Completed' || tracking?.status === 'Cancelled';

  const pollTracking = useCallback(
    async (signal) => {
      if (!activeCode) return { hasChanges: false };
      setFetchError('');
      try {
        const res = await apiRequest(`/bookings/track/${encodeURIComponent(activeCode)}`, {
          signal,
        });
        const next = res.tracking;
        let hasChanges = false;
        setTracking((prev) => {
          if (
            !prev ||
            prev.status !== next.status ||
            prev.paymentStatus !== next.paymentStatus ||
            (prev.statusHistory?.length || 0) !== (next.statusHistory?.length || 0)
          ) {
            hasChanges = true;
          }
          return next;
        });
        setLoading(false);
        return {
          hasChanges,
          isTerminal: next.status === 'Completed' || next.status === 'Cancelled',
        };
      } catch (err) {
        if (err.name === 'AbortError') throw err;
        setLoading(false);
        setTracking(null);
        setFetchError(err.message || 'Tracking ID not found.');
        return { hasChanges: false, isTerminal: err.status === 404 || err.status === 400 };
      }
    },
    [activeCode]
  );

  const { isPolling, lastSyncedAt, triggerNow } = useSmartPolling(pollTracking, {
    enabled: Boolean(activeCode),
    isTerminal,
    baseIntervalMs: 5000,
    maxIntervalMs: 20000,
    deps: [activeCode],
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleaned = inputCode.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setActiveCode(cleaned);
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 sm:p-8">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          Public Booking Tracker
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
          Enter a Sahulat tracking number (e.g.{' '}
          <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
            SH-2026-0001
          </span>
          ) to view live status milestones without exposing private customer details.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="text"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              placeholder="Enter tracking number e.g. SH-2026-0001"
              aria-label="Tracking number"
              className="w-full pl-10 pr-4 py-2.5 text-sm font-mono-tabular border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] transition-colors cursor-pointer whitespace-nowrap"
          >
            Track Status
          </button>
        </form>
      </div>

      {loading && activeCode && (
        <div className="mt-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-8 animate-pulse h-52" />
      )}

      {fetchError && (
        <div
          role="alert"
          className="mt-6 bg-[var(--bg-surface)] border border-[var(--state-error)]/40 rounded-xl p-6 text-sm text-[var(--state-error)]"
        >
          {fetchError}
        </div>
      )}

      {tracking && (
        <div className="mt-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
            <div>
              <span className="font-mono-tabular text-xs font-semibold text-[var(--brand-accent)]">
                {tracking.trackingNumber}
              </span>
              <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] mt-1">
                {tracking.serviceTitle}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                <span>{tracking.category}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                  {tracking.area}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  {tracking.scheduledDate} ({tracking.timeSlot})
                </span>
              </div>
            </div>

            <div className="flex flex-col items-end gap-2">
              <StatusBadgeText status={tracking.status} />
              {!isTerminal && (
                <button
                  type="button"
                  onClick={triggerNow}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--brand-accent)] cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      isPolling ? 'animate-spin text-[var(--brand-accent)]' : ''
                    }`}
                    aria-hidden="true"
                  />
                  <span>
                    {lastSyncedAt
                      ? `Live sync ${lastSyncedAt.toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}`
                      : 'Polling live'}
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg p-4 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-[var(--text-secondary)]">Assigned Specialist:</span>
              <span className="font-semibold text-[var(--text-primary)]">
                {tracking.providerFirstName}
              </span>
              {tracking.providerVerified && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--state-success)]">
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  Verified
                </span>
              )}
            </div>
            <StatusBadgeText status={tracking.paymentStatus} />
          </div>

          {/* Immutable Timeline */}
          <div>
            <h3 className="text-sm font-bold text-[var(--text-primary)] mb-4">
              Immutable Status History
            </h3>
            <ol className="space-y-4 border-l border-[var(--border-subtle)] ml-2 pl-5">
              {(tracking.statusHistory || []).map((entry, idx) => (
                <li key={`${entry.status}-${idx}`} className="relative">
                  <span
                    className="w-2.5 h-2.5 rounded-full bg-[var(--brand-accent)] absolute -left-[25px] top-1.5"
                    aria-hidden="true"
                  />
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      {entry.status}
                    </span>
                    <span className="font-mono-tabular text-xs text-[var(--text-secondary)]">
                      {new Date(entry.timestamp).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {entry.note} · Updated by {entry.changedByRole}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
