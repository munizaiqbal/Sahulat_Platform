import { Bell, Check, CheckCheck, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function NotificationPanel({
  notifications,
  unreadCount,
  isPolling,
  lastSyncedAt,
  onMarkRead,
  onMarkAllRead,
  onRefresh,
}) {
  return (
    <section
      aria-label="Notifications"
      className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5">
          <Bell className="w-5 h-5 text-[var(--brand-accent)]" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Activity Alerts
          </h2>
          <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
            · {unreadCount} unread
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--brand-accent)] cursor-pointer whitespace-nowrap shrink-0"
            title="Refresh alerts now"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                isPolling ? 'animate-spin text-[var(--brand-accent)]' : ''
              }`}
              aria-hidden="true"
            />
            <span>
              {lastSyncedAt
                ? `Synced ${lastSyncedAt.toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })}`
                : 'Syncing'}
            </span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mark all read</span>
            </button>
          )}
        </div>
      </div>

      {notifications.length === 0 ? (
        <p className="py-6 text-sm text-[var(--text-secondary)]">
          No alerts yet. Live booking and payment updates will appear here automatically.
        </p>
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)] max-h-80 overflow-y-auto">
          {notifications.map((item) => (
            <li
              key={item._id}
              className={`py-3.5 flex items-start justify-between gap-3 ${
                item.read ? 'opacity-75' : 'bg-[var(--brand-soft)]/50 -mx-2 px-2 rounded-lg'
              }`}
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                  {item.message}
                </p>
                <div className="mt-1.5 flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                  <span>
                    {new Date(item.createdAt).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  {item.trackingNumber && (
                    <>
                      <span aria-hidden="true">·</span>
                      <Link
                        to={`/track/${item.trackingNumber}`}
                        className="font-mono-tabular font-medium text-[var(--brand-accent)] hover:underline"
                      >
                        {item.trackingNumber}
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {!item.read && (
                <button
                  type="button"
                  onClick={() => onMarkRead(item._id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[var(--brand-accent)] border border-[var(--border-subtle)] rounded-md hover:bg-[var(--bg-elevated)] shrink-0 cursor-pointer"
                  aria-label={`Mark notification "${item.title}" as read`}
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Read</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
