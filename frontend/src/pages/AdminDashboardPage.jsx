import { useCallback, useEffect, useState } from 'react';
import {
  Download,
  Printer,
  ShieldCheck,
  XCircle,
  ExternalLink,
  Search,
  AlertCircle,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';
import StatusBadgeText from '../components/StatusBadgeText.jsx';

const STATUSES = ['', 'Requested', 'Accepted', 'On the way', 'In Progress', 'Completed', 'Cancelled'];
const CATEGORIES = ['', 'Home Services', 'Health Appointments', 'Tutoring & Bills'];
const AREAS = [
  '',
  'Gulshan-e-Iqbal',
  'Clifton',
  'DHA Phase 6',
  'PECHS',
  'Bahadurabad',
  'North Nazimabad',
  'Model Town',
  'Bahria Town',
];

export default function AdminDashboardPage() {
  const [analytics, setAnalytics] = useState(null);
  const [providers, setProviders] = useState([]);
  const [providerFilter, setProviderFilter] = useState('Pending');

  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [area, setArea] = useState('');
  const [page, setPage] = useState(1);

  const [rejectReason, setRejectReason] = useState({});
  const [error, setError] = useState('');

  const loadAnalyticsAndProviders = useCallback(async () => {
    try {
      const [aRes, pRes] = await Promise.all([
        apiRequest('/admin/analytics'),
        apiRequest(
          `/admin/providers${providerFilter ? `?status=${encodeURIComponent(providerFilter)}` : ''}`
        ),
      ]);
      setAnalytics(aRes.analytics);
      setProviders(pRes.providers || []);
    } catch (err) {
      setError(err.message || 'Failed to load admin analytics.');
    }
  }, [providerFilter]);

  const loadBookings = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: String(page), limit: '10' });
      if (search.trim()) params.set('search', search.trim());
      if (status) params.set('status', status);
      if (category) params.set('category', category);
      if (area) params.set('area', area);

      const res = await apiRequest(`/admin/bookings?${params.toString()}`);
      setBookings(res.bookings || []);
      setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
    } catch (err) {
      setError(err.message || 'Failed to load bookings.');
    }
  }, [area, category, page, search, status]);

  useEffect(() => {
    loadAnalyticsAndProviders();
  }, [loadAnalyticsAndProviders]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleVerifyDecision = async (profileId, decision) => {
    setError('');
    try {
      await apiRequest(`/admin/providers/${profileId}/verify`, {
        method: 'PATCH',
        body: {
          decision,
          rejectionReason: rejectReason[profileId] || '',
        },
      });
      loadAnalyticsAndProviders();
    } catch (err) {
      setError(err.message || 'Verification update failed.');
    }
  };

  const handleViewDoc = async (profileId, docId) => {
    try {
      const res = await apiRequest(`/providers/${profileId}/documents/${docId}/url`);
      if (res.url) {
        const a = document.createElement('a');
        a.href = res.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.click();
      }
    } catch (err) {
      setError(err.message || 'Unable to inspect document.');
    }
  };

  const handleExportCsv = async () => {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (status) params.set('status', status);
      if (category) params.set('category', category);
      if (area) params.set('area', area);

      const csvText = await apiRequest(`/admin/bookings/export?${params.toString()}`);
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `sahulat-bookings-report-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'CSV export failed.');
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
        <div>
          <p className="text-xs font-semibold text-[var(--brand-accent)]">
            Marketplace Operations
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
            Admin Control Console
          </h1>
        </div>
        <div className="flex items-center gap-3 no-print">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--brand-accent)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 p-4 rounded-xl border border-[var(--state-error)]/40 bg-[var(--bg-surface)] text-sm text-[var(--state-error)]"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Strip */}
      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5">
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Collected Revenue (Simulated)
            </p>
            <p className="font-mono-tabular text-2xl font-bold text-[var(--text-primary)] mt-1">
              PKR {analytics.revenue.paidRevenuePkr.toLocaleString()}
            </p>
            <p className="text-xs text-[var(--state-success)] mt-1 tabular-nums">
              {analytics.revenue.paidBookingsCount} paid bookings
            </p>
          </div>
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5">
            <p className="text-xs font-medium text-[var(--text-secondary)]">Pending Settlement</p>
            <p className="font-mono-tabular text-2xl font-bold text-[var(--text-primary)] mt-1">
              PKR {analytics.revenue.pendingRevenuePkr.toLocaleString()}
            </p>
            <p className="text-xs text-[var(--state-warning)] mt-1 tabular-nums">
              {analytics.revenue.unpaidBookingsCount} unpaid active jobs
            </p>
          </div>
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5">
            <p className="text-xs font-medium text-[var(--text-secondary)]">Verified Providers</p>
            <p className="font-mono-tabular text-2xl font-bold text-[var(--text-primary)] mt-1">
              {analytics.verifiedProvidersCount}
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1 tabular-nums">
              {analytics.totalUsers} total platform accounts
            </p>
          </div>
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5">
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Provider Verification Queue
            </p>
            <p className="font-mono-tabular text-2xl font-bold text-[var(--text-primary)] mt-1">
              {analytics.pendingProvidersCount}
            </p>
            <p className="text-xs text-[var(--brand-accent)] mt-1">Awaiting document decision</p>
          </div>
        </div>
      )}

      {/* Breakdowns: Status, Category, Area */}
      {analytics && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            { title: 'Bookings by Status', rows: analytics.byStatus },
            { title: 'Bookings by Category', rows: analytics.byCategory },
            { title: 'Bookings by Area', rows: analytics.byArea },
          ].map((panel) => (
            <section
              key={panel.title}
              className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5"
            >
              <h2 className="font-display text-base font-bold text-[var(--text-primary)] mb-3">
                {panel.title}
              </h2>
              {panel.rows.length === 0 ? (
                <p className="text-xs text-[var(--text-secondary)]">No data yet.</p>
              ) : (
                <ul className="space-y-2.5 text-sm">
                  {panel.rows.map((r) => (
                    <li key={r._id} className="flex items-center justify-between gap-2">
                      <span className="text-[var(--text-secondary)] truncate">{r._id}</span>
                      <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                        {r.count}
                        {typeof r.volumePkr === 'number'
                          ? ` · PKR ${r.volumePkr.toLocaleString()}`
                          : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}

      {/* Provider Verification Queue */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Provider Verification Queue
          </h2>
          <div className="flex items-center gap-1.5">
            {['Pending', 'Verified', 'Rejected', ''].map((st) => (
              <button
                type="button"
                key={st || 'All'}
                onClick={() => setProviderFilter(st)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                  providerFilter === st
                    ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {st || 'All'}
              </button>
            ))}
          </div>
        </div>

        {providers.length === 0 ? (
          <p className="py-6 text-sm text-[var(--text-secondary)]">
            No providers match this status filter.
          </p>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {providers.map((p) => (
              <div
                key={p._id}
                className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                      {p.user?.name}
                    </h3>
                    <StatusBadgeText status={p.verificationStatus} className="text-xs" />
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    {p.user?.email} · {p.user?.phone} · Categories: {p.categories.join(', ')}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(p.documents || []).map((doc) => (
                      <button
                        type="button"
                        key={doc._id}
                        onClick={() => handleViewDoc(p._id, doc._id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[var(--brand-accent)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-md hover:bg-[var(--brand-soft)] cursor-pointer"
                      >
                        <span>
                          {doc.docType}: {doc.originalName}
                        </span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 no-print">
                  <input
                    type="text"
                    placeholder="Rejection reason (optional)"
                    value={rejectReason[p._id] || ''}
                    onChange={(e) =>
                      setRejectReason((prev) => ({ ...prev, [p._id]: e.target.value }))
                    }
                    className="px-3 py-1.5 text-xs border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => handleVerifyDecision(p._id, 'Verified')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-[#2F4829] text-white dark:bg-[#95D582] dark:text-[#090B09] rounded-lg hover:opacity-90 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Verify</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerifyDecision(p._id, 'Rejected')}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[var(--state-error)] border border-[var(--state-error)]/40 rounded-lg hover:bg-[var(--state-error)]/10 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Searchable Bookings Table */}
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Marketplace Bookings ({pagination.total})
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 no-print">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Search SH-2026-... or address"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-xs border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
          >
            {STATUSES.map((s) => (
              <option key={s || 'all'} value={s}>
                {s || 'All Statuses'}
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
          >
            {CATEGORIES.map((c) => (
              <option key={c || 'all'} value={c}>
                {c || 'All Categories'}
              </option>
            ))}
          </select>

          <select
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
          >
            {AREAS.map((a) => (
              <option key={a || 'all'} value={a}>
                {a || 'All Areas'}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-[var(--text-secondary)] border-b border-[var(--border-subtle)]">
              <tr>
                <th className="py-2.5 pr-4">Tracking</th>
                <th className="py-2.5 pr-4">Service</th>
                <th className="py-2.5 pr-4">Customer</th>
                <th className="py-2.5 pr-4">Provider</th>
                <th className="py-2.5 pr-4">Area</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {bookings.map((b) => (
                <tr key={b._id} className="hover:bg-[var(--bg-elevated)]/70">
                  <td className="py-3 pr-4 font-mono-tabular text-xs font-semibold text-[var(--brand-accent)]">
                    {b.trackingNumber}
                  </td>
                  <td className="py-3 pr-4 font-medium">{b.service?.title}</td>
                  <td className="py-3 pr-4 text-[var(--text-secondary)]">{b.customer?.name}</td>
                  <td className="py-3 pr-4 text-[var(--text-secondary)]">{b.provider?.name}</td>
                  <td className="py-3 pr-4 text-[var(--text-secondary)]">{b.area}</td>
                  <td className="py-3 pr-4">
                    <StatusBadgeText status={b.status} className="text-xs" />
                  </td>
                  <td className="py-3 text-right font-mono-tabular font-semibold">
                    PKR {b.totalPkr.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination.pages > 1 && (
          <div className="flex items-center justify-end gap-3 pt-2 no-print">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 text-xs font-medium border border-[var(--border-subtle)] rounded-lg disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              Page {pagination.page} of {pagination.pages}
            </span>
            <button
              type="button"
              disabled={page >= pagination.pages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 text-xs font-medium border border-[var(--border-subtle)] rounded-lg disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
