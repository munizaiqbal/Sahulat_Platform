import { Link } from 'react-router-dom';

export default function BrandLogo({ to = '/' }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-2.5 text-[var(--text-primary)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 focus-visible:rounded-md"
      aria-label="Sahulat home"
    >
      <span
        className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-[var(--brand-accent)]/50 bg-[var(--bg-elevated)] text-[var(--text-primary)] font-display font-extrabold text-base tracking-tighter"
        aria-hidden="true"
      >
        S<span className="text-[var(--brand-accent)] -ml-0.5">.</span>
      </span>
      <span className="font-display text-xl font-bold tracking-[-0.03em]">
        sahul<span className="text-[var(--brand-accent)]">at</span>
      </span>
    </Link>
  );
}
