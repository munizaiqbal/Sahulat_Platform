import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo.jsx';

export default function Footer() {
  return (
    <footer className="bg-[var(--bg-page)] border-t border-[var(--border-subtle)] mt-16 no-print">
      {/* Geometric architectural wireframe motif */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <svg
          viewBox="0 0 1200 120"
          fill="none"
          className="w-full h-20 sm:h-28 text-[var(--border-subtle)]"
          aria-hidden="true"
        >
          <path
            d="M0 119H1200M0 1H1200M200 1V119M400 1V119M600 1V119M800 1V119M1000 1V119M200 119C200 54 254 1 320 1H400M400 1C466 1 520 54 520 119M600 119C600 54 654 1 720 1C786 1 840 54 840 119M840 119L920 1L1000 119M1000 60H1200"
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <BrandLogo />
          <p className="mt-3 text-sm text-[var(--text-secondary)] max-w-sm leading-relaxed">
            Sahulat (سہولت) connects Pakistani households with verified technicians, home
            physicians, and tutors with transparent PKR pricing and live job tracking.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Platform</h3>
          <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
            <li>
              <Link to="/services" className="hover:text-[var(--brand-accent)] transition-colors">
                Browse Services
              </Link>
            </li>
            <li>
              <Link to="/track" className="hover:text-[var(--brand-accent)] transition-colors">
                Public Booking Tracker
              </Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-[var(--brand-accent)] transition-colors">
                Apply as a Service Provider
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Access & Support</h3>
          <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
            <li>
              <Link to="/login" className="hover:text-[var(--brand-accent)] transition-colors">
                Customer & Provider Sign In
              </Link>
            </li>
            <li>Coverage: Karachi & Lahore residential zones</li>
            <li>Wallet: Simulated PKR checkout with idempotency</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[var(--border-subtle)] py-4 px-4 sm:px-6 lg:px-8 max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <span>© {new Date().getFullYear()} Sahulat Services Platform.</span>
        <span>Verified home, health, and tutoring services.</span>
      </div>
    </footer>
  );
}
