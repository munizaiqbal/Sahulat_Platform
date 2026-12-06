import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  PlusCircle,
  Receipt,
  Star,
  ChevronDown,
  ChevronUp,
  CreditCard,
  AlertCircle,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSmartPolling } from '../hooks/useSmartPolling.js';
import StatusBadgeText from '../components/StatusBadgeText.jsx';
import NotificationPanel from '../components/NotificationPanel.jsx';
import PaymentModal from '../components/PaymentModal.jsx';
import ReviewModal from '../components/ReviewModal.jsx';

const STATUS_FILTERS = [
  'All',
  'Requested',
  'Accepted',
  'On the way',
  'In Progress',
  'Completed',
  'Cancelled',
];

export default function CustomerDashboardPage() {
  const { user, updateWalletBalanceLocal } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loadingBookings, setLoadingBookings] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  const [walletBalance, setWalletBalance] = useState(user?.walletBalance || 0);
  const [walletTxs, setWalletTxs] = useState([]);
  const [showWalletLedger, setShowWalletLedger] = useState(false);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifCursorRef = useRef('');

  const [payBooking, setPayBooking] = useState(null);
  const [reviewBooking, setReviewBooking] = useState(null);
  const [actionError, setActionError] = useState('');

  // Smart Polling: Bookings + Wallet
  const pollBookings = useCallback(
    async (signal) => {
      const qs = statusFilter !== 'All' ? `?status=${encodeURIComponent(statusFilter)}` : '';
      const [bRes, wRes] = await Promise.all([
        apiRequest(`/bookings${qs}`, { signal }),
        apiRequest('/payments/wallet', { signal }),
      ]);

      setWalletBalance(wRes.walletBalance);
      updateWalletBalanceLocal(wRes.walletBalance);
      setWalletTxs(wRes.transactions || []);

      let hasChanges = false;
      const incoming = bRes.bookings || [];
      setBookings((prev) => {
        if (prev.length !== incoming.length) {
          hasChanges = true;
          return incoming;
        }
        const prevMap = new Map(prev.map((item) => [item._id, item]));
        for (const item of incoming) {
          const existing = prevMap.get(item._id);
          if (
            !existing ||
            existing.status !== item.status ||
            existing.paymentStatus !== item.paymentStatus ||
            existing.updatedAt !== item.updatedAt
          ) {
            hasChanges = true;
            break;
          }
        }
        return hasChanges ? incoming : prev;
      });
      setLoadingBookings(false);
      return { hasChanges };
    },
    [statusFilter, updateWalletBalanceLocal]
  );

  const { triggerNow: refreshBookings } = useSmartPolling(pollBookings, {
    enabled: true,
    baseIntervalMs: 5000,
    maxIntervalMs: 20000,
    deps: [statusFilter],
  });

  // Smart Polling: Incremental Notifications via ?since= cursor
  const pollNotifications = useCallback(async (signal) => {
    const qs = notifCursorRef.current
      ? `?since=${encodeURIComponent(notifCursorRef.current)}`
      : '';
    const res = await apiRequest(`/notifications${qs}`, { signal });
    const incoming = res.notifications || [];
    if (res.serverTime) notifCursorRef.current = res.serverTime;

    setUnreadCount(res.unreadCount || 0);
    if (incoming.length > 0) {
      setNotifications((prev) => {
        const seen = new Set(prev.map((n) => n._id));
        const merged = [...incoming.filter((n) => !seen.has(n._id)), ...prev];
        return merged.slice(0, 30);
      });
      return { hasChanges: true };
    }
    return { hasChanges: false };
  }, []);

  const {
    isPolling: isNotifPolling,
    lastSyncedAt: notifSyncedAt,
    triggerNow: refreshNotifs,
  } = useSmartPolling(pollNotifications, {
    enabled: true,
    baseIntervalMs: 5000,
    maxIntervalMs: 25000,
    deps: [],
  });

  const handleMarkRead = async (id) => {
    const res = await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
    setUnreadCount(res.unreadCount);
    setNotifications((prev) =>
      prev.map((n) => (n._id === id ? { ...n, read: true } : n))
    );
  };

  const handleMarkAllRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'PATCH' });
    setUnreadCount(0);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleCancelBooking = async (bookingId) => {
    setActionError('');
    try {
      await apiRequest(`/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: { status: 'Cancelled', note: 'Cancelled by customer' },
      });
      refreshBookings();
      refreshNotifs();
    } catch (err) {
      setActionError(err.message || 'Unable to cancel booking.');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Wallet Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-[var(--brand-accent)]">Customer Workspace</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
              Welcome back, {user?.name}
            </h1>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              Area: {user?.area} · Live booking status updates sync automatically every few seconds.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)]"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              <span>Book New Service</span>
            </Link>
            <Link
              to="/track"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[var(--brand-accent)] border border-[var(--border-subtle)] rounded-lg hover:bg-[var(--bg-elevated)]"
            >
              <span>Public Tracker</span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                <Wallet className="w-4 h-4 text-[var(--brand-accent)]" aria-hidden="true" />
                <span>Sahulat Wallet Balance</span>
              </div>
              <p className="font-mono-tabular text-3xl font-bold text-[var(--text-primary)] mt-2">
                PKR {Number(walletBalance).toLocaleString()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowWalletLedger((prev) => !prev)}
              className="text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
            >
              {showWalletLedger ? 'Hide Ledger' : 'Wallet Ledger'}
            </button>
          </div>

          <p className="mt-4 text-xs text-[var(--text-secondary)]">
            Idempotent wallet payments guarantee zero duplicate charges on network retries. You can
            also top up simulated funds during checkout.
          </p>
        </div>
      </div>

      {showWalletLedger && (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)] mb-3">
            Recent Sahulat Wallet Transactions
          </h2>
          {walletTxs.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)]">
              No wallet transactions recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="text-xs text-[var(--text-secondary)] border-b border-[var(--border-subtle)]">
                  <tr>
                    <th className="py-2 pr-4">Reference</th>
                    <th className="py-2 pr-4">Description</th>
                    <th className="py-2 pr-4">Channel</th>
                    <th className="py-2 pr-4 text-right">Amount</th>
                    <th className="py-2 text-right">Balance After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {walletTxs.map((tx) => (
                    <tr key={tx._id}>
                      <td className="py-2.5 pr-4 font-mono-tabular text-xs">{tx.reference}</td>
                      <td className="py-2.5 pr-4">{tx.description}</td>
                      <td className="py-2.5 pr-4 text-[var(--text-secondary)]">{tx.method}</td>
                      <td
                        className={`py-2.5 pr-4 text-right font-mono-tabular font-semibold ${
                          tx.type === 'Credit'
                            ? 'text-[var(--state-success)]'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {tx.type === 'Credit' ? '+' : '-'}PKR {tx.amountPkr.toLocaleString()}
                      </td>
                      <td className="py-2.5 text-right font-mono-tabular">
                        PKR {tx.balanceAfterPkr.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 p-4 rounded-xl border border-[var(--state-error)]/30 bg-[var(--bg-surface)] text-sm text-[var(--state-error)]"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Main Content Split: Bookings + Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                My Bookings
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_FILTERS.map((st) => (
                  <button
                    type="button"
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      statusFilter === st
                        ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)]'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {loadingBookings ? (
              <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
                Loading bookings...
              </div>
            ) : bookings.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm text-[var(--text-secondary)]">
                  No bookings found for this filter.
                </p>
                <Link
                  to="/services"
                  className="mt-3 inline-block px-4 py-2 text-xs font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg"
                >
                  Browse Services
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {bookings.map((b) => {
                  const isExpanded = expandedId === b._id;
                  const canPay = b.paymentStatus === 'Unpaid' && b.status !== 'Cancelled';
                  const canCancel =
                    (b.status === 'Requested' || b.status === 'Accepted') &&
                    b.paymentStatus !== 'Paid';
                  const canReview = b.status === 'Completed' && !b.hasReview;

                  return (
                    <article key={b._id} className="py-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
                            <Link
                              to={`/track/${b.trackingNumber}`}
                              className="font-mono-tabular font-semibold text-[var(--brand-accent)] hover:underline"
                            >
                              {b.trackingNumber}
                            </Link>
                            <span aria-hidden="true">·</span>
                            <span>{b.scheduledDate}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{b.timeSlot}</span>
                          </div>
                          <h3 className="font-display text-lg font-bold text-[var(--text-primary)] mt-1">
                            {b.service?.title || 'Sahulat Service'}
                          </h3>
                          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                            Provider:{' '}
                            <strong className="text-[var(--text-primary)]">
                              {b.provider?.name}
                            </strong>{' '}
                            · {b.area} — {b.address}
                          </p>
                        </div>

                        <div className="flex flex-col sm:items-end gap-1.5">
                          <StatusBadgeText status={b.status} />
                          <div className="flex items-center gap-2 text-xs">
                            <span className="font-mono-tabular font-bold text-[var(--text-primary)]">
                              PKR {b.totalPkr.toLocaleString()}
                            </span>
                            <span aria-hidden="true">·</span>
                            <StatusBadgeText status={b.paymentStatus} className="text-xs" />
                          </div>
                        </div>
                      </div>

                      {/* Actions Row */}
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        {canPay && (
                          <button
                            type="button"
                            onClick={() => setPayBooking(b)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Pay with Sahulat Wallet</span>
                          </button>
                        )}

                        <Link
                          to={`/bookings/${b._id}/receipt`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[var(--brand-accent)] border border-[var(--border-subtle)] rounded-lg hover:bg-[var(--bg-elevated)]"
                        >
                          <Receipt className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Receipt & QR</span>
                        </Link>

                        {canReview && (
                          <button
                            type="button"
                            onClick={() => setReviewBooking(b)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[var(--state-warning)] border border-[var(--state-warning)]/30 bg-[var(--state-warning)]/10 rounded-lg hover:opacity-90 cursor-pointer"
                          >
                            <Star className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Leave Review</span>
                          </button>
                        )}

                        {canCancel && (
                          <button
                            type="button"
                            onClick={() => handleCancelBooking(b._id)}
                            className="px-3 py-2 text-xs font-semibold text-[var(--state-error)] border border-[var(--state-error)]/30 rounded-lg hover:bg-[var(--state-error)]/10 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : b._id)}
                          className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <span>{isExpanded ? 'Hide Timeline' : 'Status History'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="mt-3 p-4 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                          <ol className="space-y-2.5 text-xs">
                            {(b.statusHistory || []).map((entry, idx) => (
                              <li key={idx} className="flex items-start justify-between gap-3">
                                <div>
                                  <span className="font-bold text-[var(--text-primary)]">
                                    {entry.status}
                                  </span>
                                  <span className="text-[var(--text-secondary)]">
                                    {' '}
                                    — {entry.note}
                                  </span>
                                </div>
                                <span className="font-mono-tabular text-[var(--text-secondary)] shrink-0">
                                  {new Date(entry.timestamp).toLocaleString()}
                                </span>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4">
          <NotificationPanel
            notifications={notifications}
            unreadCount={unreadCount}
            isPolling={isNotifPolling}
            lastSyncedAt={notifSyncedAt}
            onMarkRead={handleMarkRead}
            onMarkAllRead={handleMarkAllRead}
            onRefresh={refreshNotifs}
          />
        </div>
      </div>

      {payBooking && (
        <PaymentModal
          booking={payBooking}
          walletBalance={walletBalance}
          onClose={() => setPayBooking(null)}
          onPaid={() => {
            setPayBooking(null);
            refreshBookings();
            refreshNotifs();
          }}
        />
      )}

      {reviewBooking && (
        <ReviewModal
          booking={reviewBooking}
          onClose={() => setReviewBooking(null)}
          onSubmitted={() => {
            setReviewBooking(null);
            refreshBookings();
          }}
        />
      )}
    </div>
  );
}
