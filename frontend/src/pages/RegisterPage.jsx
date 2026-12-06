import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, UserPlus } from 'lucide-react';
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

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+92 300 ');
  const [area, setArea] = useState('Gulshan-e-Iqbal');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await register({
        name,
        email,
        phone,
        area,
        password,
        role,
      });
      const dest =
        res.user.role === 'provider' ? '/dashboard/provider' : '/dashboard/customer';
      navigate(dest, { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
          Create a Sahulat Account
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Join as a household customer or apply as a service provider.
        </p>

        {/* Role Selector */}
        <div className="mt-5 grid grid-cols-2 gap-1.5 p-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg">
          {[
            { id: 'customer', label: 'Customer' },
            { id: 'provider', label: 'Provider' },
          ].map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setRole(item.id)}
              className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                role === item.id
                  ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] shadow-xs'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="reg-name"
              className="block text-sm font-semibold text-[var(--text-primary)] mb-1"
            >
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Sanaullah Khan"
              className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="reg-email"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1"
              >
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@sahulat.pk"
                className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="reg-phone"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1"
              >
                Mobile Phone
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="reg-area"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1"
              >
                Primary Area
              </label>
              <select
                id="reg-area"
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

            <div>
              <label
                htmlFor="reg-password"
                className="block text-sm font-semibold text-[var(--text-primary)] mb-1"
              >
                Password (min 6 chars)
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-lg bg-[var(--bg-elevated)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 text-sm font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" aria-hidden="true" />
            <span>{loading ? 'Creating account...' : `Register as ${role}`}</span>
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[var(--text-secondary)]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[var(--brand-accent)] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
