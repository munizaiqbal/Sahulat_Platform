import {
  CheckCircle2,
  Clock,
  Navigation,
  Wrench,
  XCircle,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';

const STATUS_MAP = {
  Requested: { color: 'text-[var(--state-warning)]', Icon: Clock, label: 'Requested' },
  Accepted: { color: 'text-[var(--brand-accent)]', Icon: CheckCircle2, label: 'Accepted' },
  'On the way': { color: 'text-[var(--state-success)]', Icon: Navigation, label: 'On the way' },
  'In Progress': { color: 'text-[var(--brand-accent)]', Icon: Wrench, label: 'In Progress' },
  Completed: { color: 'text-[var(--state-success)]', Icon: CheckCircle2, label: 'Completed' },
  Cancelled: { color: 'text-[var(--state-error)]', Icon: XCircle, label: 'Cancelled' },
  Verified: { color: 'text-[var(--state-success)]', Icon: ShieldCheck, label: 'Verified Provider' },
  Pending: { color: 'text-[var(--state-warning)]', Icon: Clock, label: 'Pending Review' },
  Unverified: { color: 'text-[var(--text-secondary)]', Icon: AlertCircle, label: 'Unverified' },
  Rejected: { color: 'text-[var(--state-error)]', Icon: XCircle, label: 'Rejected' },
  Paid: { color: 'text-[var(--state-success)]', Icon: CheckCircle2, label: 'Paid' },
  Unpaid: { color: 'text-[var(--state-warning)]', Icon: Clock, label: 'Unpaid' },
};

export default function StatusBadgeText({ status, className = '' }) {
  const cfg = STATUS_MAP[status] || {
    color: 'text-[var(--text-secondary)]',
    Icon: Clock,
    label: status || 'Unknown',
  };
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap shrink-0 ${cfg.color} ${className}`}
    >
      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
