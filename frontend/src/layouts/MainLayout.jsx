import { Sun, Moon } from 'lucide-react';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function MainLayout({ children }) {
  const { theme, toggleTheme } = useTheme();
  const { lang, toggleLanguage } = useLanguage();

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-primary)] transition-colors duration-200">
      <Navbar />

      {/* Workspace Appearance & Language Bar inside main viewport (keeps Top Bar strictly 3-zone) */}
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 no-print">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--brand-accent)]">Sahulat</span>
            <span aria-hidden="true">·</span>
            <span className="font-urdu text-sm text-[var(--text-primary)]">سہولت</span>
            <span aria-hidden="true">·</span>
            <span>Karachi & Lahore</span>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Light / Dark Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light mode with dark olive green' : 'dark mode with light green'}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-[var(--brand-accent)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[var(--brand-accent)]" aria-hidden="true" />
                  <span>Light · Dark Olive</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[var(--brand-accent)]" aria-hidden="true" />
                  <span>Dark · Light Green</span>
                </>
              )}
            </button>

            {/* EN / Urdu Switch */}
            <div
              role="group"
              aria-label="Language switch"
              className="inline-flex items-center p-0.5 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-lg"
            >
              <button
                type="button"
                onClick={() => lang !== 'en' && toggleLanguage()}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  lang === 'en'
                    ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => lang !== 'ur' && toggleLanguage()}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  lang === 'ur'
                    ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                اردو
              </button>
            </div>
          </div>
        </div>
      </div>

      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
