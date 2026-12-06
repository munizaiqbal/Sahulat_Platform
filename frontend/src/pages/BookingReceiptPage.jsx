import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { Printer, ArrowLeft, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import StatusBadgeText from '../components/StatusBadgeText.jsx';

export default function BookingReceiptPage() {
  const { id } = useParams();
  const [receipt, setReceipt] = useState(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadReceipt() {
      setLoading(true);
      setError('');
      try {
        const res = await apiRequest(`/payments/bookings/${id}/receipt`);
        if (!active) return;
        setReceipt(res.receipt);

        const trackUrl = `${window.location.origin}/track/${res.receipt.trackingNumber}`;
        const qr = await QRCode.toDataURL(trackUrl, {
          width: 180,
          margin: 1,
          color: { dark: '#111827', light: '#FFFFFF' },
        });
        if (active) setQrDataUrl(qr);
      } catch (err) {
        if (active) setError(err.message || 'Unable to load booking receipt.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadReceipt();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="h-80 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !receipt) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="bg-[var(--bg-surface)] border border-[var(--state-error)]/40 rounded-xl p-6 text-sm text-[var(--state-error)]">
          {error || 'Receipt unavailable.'}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between gap-4 mb-6 no-print">
        <Link
          to="/dashboard/customer"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--brand-accent)] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </Link>

        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] cursor-pointer"
        >
          <Printer className="w-4 h-4" aria-hidden="true" />
          <span>Print / Save PDF</span>
        </button>
      </div>

      <article className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 sm:p-8 space-y-6 print:bg-white print:text-black print:border-gray-300">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
          <div>
            <p className="font-display text-2xl font-extrabold text-[var(--brand-accent)] print:text-black">
              Sahulat Receipt
            </p>
            <p className="font-mono-tabular text-sm text-[var(--brand-accent)] print:text-black font-semibold mt-1">
              Tracking: {receipt.trackingNumber}
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Scheduled: {receipt.scheduledDate} · {receipt.timeSlot}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <StatusBadgeText status={receipt.paymentStatus} />
            <StatusBadgeText status={receipt.status} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div>
            <h2 className="text-xs font-semibold text-[var(--text-secondary)]">Customer</h2>
            <p className="font-semibold text-[var(--text-primary)] mt-1">{receipt.customerName}</p>
            <p className="text-[var(--text-secondary)]">{receipt.customerEmail}</p>
            <p className="text-[var(--text-secondary)] mt-1">
              {receipt.area} — {receipt.address}
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold text-[var(--text-secondary)]">
              Assigned Provider
            </h2>
            <p className="font-semibold text-[var(--text-primary)] mt-1">{receipt.providerName}</p>
            {receipt.providerVerified && (
              <p className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--state-success)] mt-1">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Admin-Verified Provider</span>
              </p>
            )}
          </div>
        </div>

        <div className="border border-[var(--border-subtle)] rounded-lg divide-y divide-[var(--border-subtle)] text-sm">
          <div className="p-3.5 flex items-center justify-between">
            <span>
              {receipt.serviceTitle} ({receipt.category})
            </span>
            <span className="font-mono-tabular font-medium">
              PKR {receipt.pricePkr.toLocaleString()}
            </span>
          </div>
          <div className="p-3.5 flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">Sahulat Platform & Protection Fee</span>
            <span className="font-mono-tabular font-medium">
              PKR {receipt.platformFeePkr.toLocaleString()}
            </span>
          </div>
          <div className="p-4 flex items-center justify-between bg-[var(--bg-elevated)] font-bold text-base">
            <span>Total</span>
            <span className="font-mono-tabular text-[var(--brand-accent)]">
              PKR {receipt.totalPkr.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Payment Record + QR Code */}
        <div className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
          <div className="sm:col-span-8 text-xs text-[var(--text-secondary)] space-y-1.5">
            {receipt.payment ? (
              <>
                <p>
                  <strong className="text-[var(--text-primary)]">Transaction Ref:</strong>{' '}
                  <span className="font-mono-tabular">{receipt.payment.transactionRef}</span>
                </p>
                <p>
                  <strong className="text-[var(--text-primary)]">Payment Method:</strong>{' '}
                  {receipt.payment.method}
                </p>
                <p>
                  <strong className="text-[var(--text-primary)]">Paid At:</strong>{' '}
                  <span className="font-mono-tabular">
                    {new Date(receipt.payment.paidAt).toLocaleString()}
                  </span>
                </p>
                <p>
                  <strong className="text-[var(--text-primary)]">Idempotency Key:</strong>{' '}
                  <span className="font-mono-tabular break-all">
                    {receipt.payment.idempotencyKey}
                  </span>
                </p>
              </>
            ) : (
              <p className="text-[var(--state-warning)] font-medium">
                Payment is pending. Settle from Sahulat Wallet on your Customer Dashboard.
              </p>
            )}
          </div>

          <div className="sm:col-span-4 flex flex-col items-center sm:items-end">
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt={`QR code for public tracking of ${receipt.trackingNumber}`}
                className="w-32 h-32 border border-[var(--border-subtle)] rounded-lg p-2 bg-white"
              />
            )}
            <Link
              to={`/track/${receipt.trackingNumber}`}
              className="mt-2 text-xs font-semibold text-[var(--brand-accent)] hover:underline no-print"
            >
              Open Public Tracker
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}
