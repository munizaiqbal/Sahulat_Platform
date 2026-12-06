import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Calendar,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useSmartPolling } from '../hooks/useSmartPolling.js';
import StatusBadgeText from '../components/StatusBadgeText.jsx';
import NotificationPanel from '../components/NotificationPanel.jsx';

const CATEGORIES = ['Home Services', 'Health Appointments', 'Tutoring & Bills'];
const AREAS = [
  'Gulshan-e-Iqbal',
  'Clifton',
  'DHA Phase 6',
  'PECHS',
  'Bahadurabad',
  'North Nazimabad',
  'Model Town',
  'Bahria Town',
];
const ALL_SLOTS = ['09:00 - 11:00', '11:00 - 13:00', '14:00 - 16:00', '16:00 - 18:00'];

const NEXT_STEP_ACTION = {
  Requested: { next: 'Accepted', label: 'Accept Job' },
  Accepted: { next: 'On the way', label: 'Mark On the way' },
  'On the way': { next: 'In Progress', label: 'Start Work' },
  'In Progress': { next: 'Completed', label: 'Complete Job' },
};

export default function ProviderDashboardPage() {
  const { user, providerProfile, setProviderProfile } = useAuth();

  const [profile, setProfile] = useState(providerProfile);
  const [headline, setHeadline] = useState(providerProfile?.headline || '');
  const [bio, setBio] = useState(providerProfile?.bio || '');
  const [selectedCategories, setSelectedCategories] = useState(
    providerProfile?.categories || ['Home Services']
  );
  const [selectedAreas, setSelectedAreas] = useState(
    providerProfile?.serviceAreas || ['Gulshan-e-Iqbal']
  );
  const [defaultSlots, setDefaultSlots] = useState(
    providerProfile?.defaultSlots || ALL_SLOTS
  );

  const [docType, setDocType] = useState('CNIC');
  const [docFile, setDocFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [jobs, setJobs] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifCursorRef = useRef('');

  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      try {
        const res = await apiRequest('/providers/me');
        if (!active) return;
        const p = res.profile;
        setProfile(p);
        setProviderProfile(p);
        setHeadline(p.headline || '');
        setBio(p.bio || '');
        setSelectedCategories(p.categories || []);
        setSelectedAreas(p.serviceAreas || []);
        setDefaultSlots(p.defaultSlots || ALL_SLOTS);
      } catch {
        // handled gracefully
      }
    }
    loadProfile();
    return () => {
      active = false;
    };
  }, [setProviderProfile]);

  const pollJobs = useCallback(async (signal) => {
    const res = await apiRequest('/bookings', { signal });
    const incoming = res.bookings || [];
    let hasChanges = false;
    setJobs((prev) => {
      if (prev.length !== incoming.length) {
        hasChanges = true;
        return incoming;
      }
      const prevMap = new Map(prev.map((j) => [j._id, j]));
      for (const j of incoming) {
        const old = prevMap.get(j._id);
        if (!old || old.status !== j.status || old.updatedAt !== j.updatedAt) {
          hasChanges = true;
          break;
        }
      }
      return hasChanges ? incoming : prev;
    });
    return { hasChanges };
  }, []);

  const { triggerNow: refreshJobs } = useSmartPolling(pollJobs, {
    enabled: true,
    baseIntervalMs: 5000,
    maxIntervalMs: 20000,
  });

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
        return [...incoming.filter((n) => !seen.has(n._id)), ...prev].slice(0, 30);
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
  });

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    try {
      const res = await apiRequest('/providers/profile', {
        method: 'PUT',
        body: {
          headline,
          bio,
          categories: selectedCategories,
          serviceAreas: selectedAreas,
        },
      });
      setProfile(res.profile);
      setProviderProfile(res.profile);
      setFeedback({ type: 'success', text: 'Provider profile updated.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not update profile.' });
    }
  };

  const handleUploadDoc = async (e) => {
    e.preventDefault();
    if (!docFile) {
      setFeedback({ type: 'error', text: 'Please select a JPEG, PNG, or PDF file first.' });
      return;
    }
    setFeedback({ type: '', text: '' });
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('docType', docType);
      formData.append('document', docFile);

      const res = await apiRequest('/providers/documents', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });
      setProfile(res.profile);
      setProviderProfile(res.profile);
      setDocFile(null);
      setFeedback({ type: 'success', text: res.message || 'Document uploaded to Cloudinary.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Document upload failed.' });
    } finally {
      setUploading(false);
    }
  };

  const handleOpenDocument = async (docId) => {
    try {
      const res = await apiRequest(`/providers/${profile._id}/documents/${docId}/url`);
      if (res.url) {
        const a = document.createElement('a');
        a.href = res.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.click();
      }
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to generate document link.' });
    }
  };

  const handleSaveSlots = async () => {
    setFeedback({ type: '', text: '' });
    try {
      const res = await apiRequest('/providers/availability', {
        method: 'PUT',
        body: { defaultSlots },
      });
      setProfile(res.profile);
      setFeedback({ type: 'success', text: 'Availability slots updated.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to save slots.' });
    }
  };

  const handleAdvanceJob = async (jobId, nextStatus) => {
    setFeedback({ type: '', text: '' });
    try {
      await apiRequest(`/bookings/${jobId}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      });
      refreshJobs();
      refreshNotifs();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not update job status.' });
    }
  };

  const handleReapply = async () => {
    setFeedback({ type: '', text: '' });
    try {
      const res = await apiRequest('/providers/reapply', { method: 'POST' });
      setProfile(res.profile);
      setProviderProfile(res.profile);
      setFeedback({
        type: 'success',
        text: res.message || 'Application resubmitted for Admin review.',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not resubmit application.' });
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header & Verification Status */}
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[var(--brand-accent)]">
            Provider Operations Portal
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)] mt-1">
            {user?.name}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {profile?.headline || 'Complete onboarding documents to receive customer bookings.'}
          </p>
        </div>

        <div className="flex flex-col md:items-end gap-1.5">
          <StatusBadgeText status={profile?.verificationStatus || 'Unverified'} />
          {profile?.verificationStatus === 'Rejected' && (
            <div className="flex flex-wrap items-center gap-2 md:justify-end">
              {profile?.rejectionReason && (
                <p className="text-xs text-[var(--state-error)]">
                  Reason: {profile.rejectionReason}
                </p>
              )}
              {profile?.documents?.length > 0 && (
                <button
                  type="button"
                  onClick={handleReapply}
                  className="px-3 py-1 text-xs font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-md hover:bg-[var(--brand-hover)] cursor-pointer"
                >
                  Resubmit Application
                </button>
              )}
            </div>
          )}
          <p className="text-xs text-[var(--text-secondary)] tabular-nums">
            Rating: {profile?.averageRating ? `${profile.averageRating.toFixed(1)} / 5` : 'No reviews'}{' '}
            · {profile?.completedJobsCount || 0} completed jobs
          </p>
        </div>
      </div>

      {feedback.text && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-2 p-4 rounded-xl border text-sm bg-[var(--bg-surface)] ${
            feedback.type === 'error'
              ? 'border-[var(--state-error)]/40 text-[var(--state-error)]'
              : 'border-[var(--state-success)]/40 text-[var(--state-success)]'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Job Queue + Notifications */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] pb-4 border-b border-[var(--border-subtle)]">
              Incoming & Active Jobs
            </h2>

            {jobs.length === 0 ? (
              <p className="py-8 text-sm text-[var(--text-secondary)]">
                No jobs assigned yet. New customer bookings appear automatically via smart polling.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {jobs.map((job) => {
                  const action = NEXT_STEP_ACTION[job.status];
                  return (
                    <article key={job._id} className="py-4 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                            <span className="font-mono-tabular font-semibold text-[var(--brand-accent)]">
                              {job.trackingNumber}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{job.scheduledDate}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{job.timeSlot}</span>
                          </div>
                          <h3 className="font-display text-base font-bold text-[var(--text-primary)] mt-1">
                            {job.service?.title}
                          </h3>
                          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                            Customer: {job.customer?.name} ({job.customer?.phone}) · {job.area} —{' '}
                            {job.address}
                          </p>
                        </div>

                        <div className="flex flex-col items-end gap-1">
                          <StatusBadgeText status={job.status} />
                          <span className="font-mono-tabular text-xs font-semibold text-[var(--text-primary)]">
                            PKR {job.totalPkr.toLocaleString()} · {job.paymentStatus}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {action && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceJob(job._id, action.next)}
                            className="px-4 py-2 text-xs font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] cursor-pointer"
                          >
                            {action.label}
                          </button>
                        )}
                        {job.status === 'Requested' && (
                          <button
                            type="button"
                            onClick={() => handleAdvanceJob(job._id, 'Cancelled')}
                            className="px-3.5 py-2 text-xs font-semibold text-[var(--state-error)] border border-[var(--state-error)]/30 rounded-lg hover:bg-[var(--state-error)]/10 cursor-pointer"
                          >
                            Decline
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <NotificationPanel
            notifications={notifications}
            unreadCount={unreadCount}
            isPolling={isNotifPolling}
            lastSyncedAt={notifSyncedAt}
            onMarkRead={async (id) => {
              const res = await apiRequest(`/notifications/${id}/read`, { method: 'PATCH' });
              setUnreadCount(res.unreadCount);
              setNotifications((prev) =>
                prev.map((n) => (n._id === id ? { ...n, read: true } : n))
              );
            }}
            onMarkAllRead={async () => {
              await apiRequest('/notifications/read-all', { method: 'PATCH' });
              setUnreadCount(0);
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
            }}
            onRefresh={refreshNotifs}
          />
        </div>

        {/* Right: Document Upload + Availability + Profile */}
        <div className="lg:col-span-5 space-y-6">
          {/* Document Upload (Multer -> Cloudinary) */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Upload className="w-4 h-4 text-[var(--brand-accent)]" aria-hidden="true" />
              <span>Verification Documents</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Upload CNIC or trade/medical license (JPEG, PNG, PDF up to 3.5 MB). Stored securely on
              Cloudinary.
            </p>

            <form onSubmit={handleUploadDoc} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="doc-type"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                >
                  Document Type
                </label>
                <select
                  id="doc-type"
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                >
                  <option value="CNIC">National CNIC</option>
                  <option value="Certificate">Trade Certificate</option>
                  <option value="License">PMDC / Professional License</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="doc-file"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                >
                  Select File
                </label>
                <input
                  id="doc-file"
                  type="file"
                  accept="image/jpeg,image/png,application/pdf"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border file:border-[var(--border-subtle)] file:text-xs file:font-semibold file:bg-[var(--bg-elevated)] file:text-[var(--brand-accent)]"
                />
              </div>

              <button
                type="submit"
                disabled={uploading}
                className="w-full py-2.5 text-xs font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] disabled:opacity-50 cursor-pointer"
              >
                {uploading ? 'Uploading to Cloudinary...' : 'Upload Document for Review'}
              </button>
            </form>

            {profile?.documents?.length > 0 && (
              <ul className="mt-4 pt-4 border-t border-[var(--border-subtle)] space-y-2">
                {profile.documents.map((doc) => (
                  <li
                    key={doc._id}
                    className="flex items-center justify-between gap-2 text-xs text-[var(--text-primary)]"
                  >
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <FileText
                        className="w-3.5 h-3.5 text-[var(--brand-accent)] shrink-0"
                        aria-hidden="true"
                      />
                      <strong>{doc.docType}:</strong> {doc.originalName}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleOpenDocument(doc._id)}
                      className="inline-flex items-center gap-1 text-[var(--brand-accent)] font-semibold hover:underline shrink-0 cursor-pointer"
                    >
                      <span>View</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Availability Calendar Manager */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--brand-accent)]" aria-hidden="true" />
              <span>Availability Time Slots</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Toggle the daily arrival windows customers can book. Booked slots automatically lock.
            </p>

            <div className="mt-3 grid grid-cols-2 gap-2">
              {ALL_SLOTS.map((slot) => {
                const active = defaultSlots.includes(slot);
                return (
                  <button
                    type="button"
                    key={slot}
                    onClick={() =>
                      setDefaultSlots((prev) =>
                        prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
                      )
                    }
                    className={`py-2 px-2.5 text-xs font-mono-tabular rounded-lg border cursor-pointer ${
                      active
                        ? 'border-[var(--brand-accent)] bg-[var(--brand-soft)] text-[var(--brand-accent)] font-semibold'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={handleSaveSlots}
              className="mt-3 w-full py-2 text-xs font-semibold text-[var(--brand-accent)] border border-[var(--border-subtle)] rounded-lg hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              Save Availability
            </button>
          </section>

          {/* Profile Settings */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Service Profile
            </h2>
            <form onSubmit={handleSaveProfile} className="mt-3 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                  Professional Headline
                </label>
                <input
                  type="text"
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                  Categories
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() =>
                        setSelectedCategories((prev) =>
                          prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c]
                        )
                      }
                      className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                        selectedCategories.includes(c)
                          ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                  Coverage Areas
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {AREAS.map((a) => (
                    <button
                      type="button"
                      key={a}
                      onClick={() =>
                        setSelectedAreas((prev) =>
                          prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]
                        )
                      }
                      className={`px-2.5 py-1 text-xs rounded-md border cursor-pointer ${
                        selectedAreas.includes(a)
                          ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] border-[var(--brand-primary)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                      }`}
                    >
                      {a}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 text-xs font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] cursor-pointer"
              >
                Save Service Profile
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
