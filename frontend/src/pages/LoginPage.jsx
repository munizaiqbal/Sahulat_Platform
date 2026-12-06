import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO_ACCOUNTS = [
  { label: 'Customer Demo', email: 'customer@sahulat.pk', role: 'customer' },
  { label: 'Provider Demo', email: 'provider@sahulat.pk', role: 'provider' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const redirectForRole = (role) => {
    if (location.state?.from) return location.state.from;
    if (role === 'admin') return '/dashboard/admin';
    if (role === 'provider') return '/dashboard/provider';
    return '/dashboard/customer';
  };

  const submitCredentials = async (targetEmail, targetPassword) => {
    setError('');
    setLoading(true);
    try {
      const res = await login({ email: targetEmail, password: targetPassword });
      navigate(redirectForRole(res.user.role), { replace: true });
    } catch (err) {
      setError(err.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitCredentials(email, password);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Sign in to Sahulat
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Access your Customer Wallet or Provider Job Queue.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 p-3 rounded-lg border border-[var(--state-error)]/30 bg-[var(--state-error)]/10 text-sm text-[var(--state-error)]"
          >
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-sm font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>{loading ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        {/* Seeded Demo Quick Fill */}
        <div className="mt-6 pt-5 border-t border-[var(--border-subtle)]">
          <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2.5">
            Seeded Demo Role Sign-In (requires seeded MongoDB)
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                type="button"
                key={acc.email}
                disabled={loading}
                onClick={() => {
                  setEmail(acc.email);
                  setPassword('Sahulat@2026');
                  submitCredentials(acc.email, 'Sahulat@2026');
                }}
                className="py-2 px-2 text-xs font-semibold text-[var(--brand-accent)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg hover:bg-[var(--brand-soft)] cursor-pointer"
              >
                {acc.label.replace(' Demo', '')}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          New to Sahulat?{' '}
          <Link to="/register" className="font-semibold text-[var(--brand-accent)] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
