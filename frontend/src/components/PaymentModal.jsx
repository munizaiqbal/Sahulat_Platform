import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { X, Wallet, ShieldCheck, CheckCircle2, AlertCircle, PlusCircle } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function PaymentModal({ booking, walletBalance, onClose, onPaid }) {
  const { updateWalletBalanceLocal } = useAuth();
  const dialogRef = useRef(null);

  // Stable idempotency key per payment attempt so network retries never double-charge
  const idempotencyKey = useMemo(() => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return `sahulat-${booking._id}-${crypto.randomUUID()}`;
    }
    return `sahulat-${booking._id}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }, [booking._id]);

  const [tab, setTab] = useState('pay'); // 'pay' | 'topup'
  const [currentBalance, setCurrentBalance] = useState(walletBalance);
  const [topUpAmount, setTopUpAmount] = useState('3000');
  const [topUpMethod, setTopUpMethod] = useState('JazzCash Sim');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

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

  const insufficient = currentBalance < booking.totalPkr;

  const handlePay = async () => {
    setError('');
    setSuccessMsg('');
    setProcessing(true);
    try {
      const res = await apiRequest(`/payments/bookings/${booking._id}/pay`, {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
        body: { idempotencyKey },
      });

      if (typeof res.walletBalance === 'number') {
        setCurrentBalance(res.walletBalance);
        updateWalletBalanceLocal(res.walletBalance);
      }
      setSuccessMsg(
        res.idempotentReplay
          ? 'Payment already confirmed for this idempotency key (no duplicate charge).'
          : 'Payment confirmed from your Sahulat Wallet!'
      );
      onPaid(res);
    } catch (err) {
      setError(err.message || 'Payment failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleTopUp = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setProcessing(true);
    try {
      const res = await apiRequest('/payments/wallet/topup', {
        method: 'POST',
        body: {
          amountPkr: Number(topUpAmount),
          method: topUpMethod,
        },
      });
      setCurrentBalance(res.walletBalance);
      updateWalletBalanceLocal(res.walletBalance);
      setSuccessMsg(`Added PKR ${Number(topUpAmount).toLocaleString()} via ${topUpMethod}.`);
      setTab('pay');
    } catch (err) {
      setError(err.message || 'Top-up failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl w-full max-w-lg p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <p className="font-mono-tabular text-xs font-medium text-[var(--brand-accent)]">
              {booking.trackingNumber}
            </p>
            <h2
              id="payment-modal-title"
              className="font-display text-xl font-bold text-[var(--text-primary)] mt-0.5"
            >
              Sahulat Wallet Checkout
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            aria-label="Close payment modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mt-4 flex items-center gap-1 p-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg">
          <button
            type="button"
            onClick={() => setTab('pay')}
            className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'pay'
                ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Pay Booking
          </button>
          <button
            type="button"
            onClick={() => setTab('topup')}
            className={`flex-1 py-2 px-3 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'topup'
                ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] shadow-xs'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Add Wallet Funds
          </button>
        </div>

        {/* Wallet Balance Banner */}
        <div className="mt-4 p-4 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-[var(--brand-accent)]" aria-hidden="true" />
            <div>
              <p className="text-xs text-[var(--text-secondary)]">Available Sahulat Wallet</p>
              <p className="font-mono-tabular text-lg font-bold text-[var(--text-primary)]">
                PKR {Number(currentBalance).toLocaleString()}
              </p>
            </div>
          </div>

          {insufficient && tab === 'pay' && (
            <button
              type="button"
              onClick={() => setTab('topup')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              Top up
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 p-3 rounded-lg border border-[var(--state-error)]/30 bg-[var(--state-error)]/10 text-sm text-[var(--state-error)]"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mt-4 flex items-start gap-2 p-3 rounded-lg border border-[var(--state-success)]/30 bg-[var(--brand-soft)] text-sm text-[var(--state-success)]">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        {tab === 'pay' ? (
          <div className="mt-5 space-y-4">
            <div className="border border-[var(--border-subtle)] rounded-lg divide-y divide-[var(--border-subtle)] text-sm">
              <div className="p-3.5 flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">
                  {booking.service?.title || 'Service Charge'}
                </span>
                <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
                  PKR {booking.pricePkr.toLocaleString()}
                </span>
              </div>
              <div className="p-3.5 flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">
                  Sahulat Platform & Protection Fee
                </span>
                <span className="font-mono-tabular font-medium text-[var(--text-primary)]">
                  PKR {booking.platformFeePkr.toLocaleString()}
                </span>
              </div>
              <div className="p-3.5 flex items-center justify-between bg-[var(--bg-elevated)] font-semibold">
                <span className="text-[var(--text-primary)]">Total Payable</span>
                <span className="font-mono-tabular text-base text-[var(--brand-accent)]">
                  PKR {booking.totalPkr.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="text-xs text-[var(--text-secondary)] flex items-start gap-2">
              <ShieldCheck
                className="w-4 h-4 text-[var(--brand-accent)] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>
                Idempotency protected (
                <code className="font-mono-tabular">{idempotencyKey.slice(0, 22)}...</code>).
                Retrying never deducts your wallet twice.
              </span>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border-subtle)] rounded-lg hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                disabled={processing || insufficient}
                onClick={handlePay}
                className="px-5 py-2.5 text-sm font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] disabled:opacity-50 cursor-pointer"
              >
                {processing
                  ? 'Processing...'
                  : insufficient
                    ? 'Insufficient Wallet Balance'
                    : `Pay PKR ${booking.totalPkr.toLocaleString()}`}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleTopUp} className="mt-5 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5">
                Simulated Payment Channel
              </label>
              <div className="grid grid-cols-3 gap-2">
                {['JazzCash Sim', 'Easypaisa Sim', 'Bank Transfer Sim'].map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => setTopUpMethod(m)}
                    className={`py-2.5 px-2 text-xs font-semibold rounded-lg border cursor-pointer ${
                      topUpMethod === m
                        ? 'border-[var(--brand-accent)] bg-[var(--brand-soft)] text-[var(--brand-accent)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {m.replace(' Sim', '')}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="topup-amount"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Amount (PKR)
              </label>
              <input
                id="topup-amount"
                type="number"
                min={100}
                max={100000}
                step={50}
                value={topUpAmount}
                onChange={(e) => setTopUpAmount(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 text-sm font-mono-tabular border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setTab('pay')}
                className="px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] border border-[var(--border-subtle)] rounded-lg hover:bg-[var(--bg-elevated)] cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={processing}
                className="px-5 py-2.5 text-sm font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] disabled:opacity-50 cursor-pointer"
              >
                {processing ? 'Adding Funds...' : 'Add Funds (Simulated)'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
