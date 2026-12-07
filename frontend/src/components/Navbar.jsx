
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import BrandLogo from './BrandLogo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);
export default function Navbar() {
  const navbarRef = useRef(null);
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'admin'
      ? '/dashboard/admin'
      : user?.role === 'provider'
        ? '/dashboard/provider'
        : '/dashboard/customer';

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors py-1 border-b-2 ${
      isActive
        ? 'text-[var(--text-primary)] border-[var(--brand-accent)]'
        : 'text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)] hover:border-[var(--border-subtle)]'
    }`;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  
  useGSAP(
    () => {
      const tl = gsap.timeline({
        defaults: {
          ease: "power3.out",
        },
      });

      tl.from(".navbar-logo", {
        y: -20,
        opacity: 0,
        duration: 0.6,
      })
        .from(
          ".navbar-link",
          {
            y: -15,
            opacity: 0,
            duration: 0.5,
            stagger: 0.12,
          },
          "-=0.3",
        )
        .from(
          ".navbar-button",
          {
            y: -10,
            opacity: 0,
            duration: 0.4,
          },
          "-=0.2",
        );
    },
    { scope: navbarRef },
  );
  

  return (
    <header
      ref={navbarRef}
      className="sticky top-0 z-40  bg-[var(--bg-page)]/92 backdrop-blur-md border-b border-[var(--border-subtle)] no-print"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark */}
        <div className="navbar-logo">
          <BrandLogo />
        </div>

        {/* Zone 2: 4 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `${navLinkClass({ isActive })} navbar-link`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/services"
            className={({ isActive }) =>
              `${navLinkClass({ isActive })} navbar-link`
            }
          >
            Services
          </NavLink>
          <NavLink
            to="/track"
            className={({ isActive }) =>
              `${navLinkClass({ isActive })} navbar-link`
            }
          >
            Track
          </NavLink>
          {isAuthenticated ? (
            <NavLink
              to={dashboardPath}
              className={({ isActive }) =>
                `${navLinkClass({ isActive })} navbar-link`
              }
            >
              Dashboard
            </NavLink>
          ) : (
            <NavLink
              to="/register"
              className={({ isActive }) =>
                `${navLinkClass({ isActive })} navbar-link`
              }
            >
              Join
            </NavLink>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center gap-4 shrink-0 ">
          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleLogout}
              className="navbar-button px-4 py-2 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] rounded-lg hover:border-[var(--brand-accent)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign Out
            </button>
          ) : (
            <Link
              to="/login"
              className="navbar-button px-4 py-2 text-xs font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg hover:bg-[var(--brand-hover)] transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
          aria-expanded={mobileOpen}
          aria-label={
            mobileOpen ? "Close navigation menu" : "Open navigation menu"
          }
        >
          {mobileOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Menu className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 space-y-2">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 text-sm font-medium text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-elevated)]"
          >
            Home
          </Link>
          <Link
            to="/services"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 text-sm font-medium text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-elevated)]"
          >
            Services
          </Link>
          <Link
            to="/track"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 px-3 text-sm font-medium text-[var(--text-primary)] rounded-lg hover:bg-[var(--bg-elevated)]"
          >
            Track Booking
          </Link>
          {isAuthenticated ? (
            <>
              <Link
                to={dashboardPath}
                onClick={() => setMobileOpen(false)}
                className="block py-2.5 px-3 text-sm font-semibold text-[var(--brand-accent)] rounded-lg bg-[var(--brand-soft)]"
              >
                Dashboard ({user?.name})
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full text-left py-2.5 px-3 text-sm font-medium text-[var(--state-error)] rounded-lg hover:bg-[var(--bg-elevated)]"
              >
                Sign Out
              </button>
            </>
          ) : (
            <div className="pt-2 flex flex-col gap-2">
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center py-2.5 px-4 text-sm font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-lg"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                onClick={() => setMobileOpen(false)}
                className="w-full text-center py-2.5 px-4 text-sm font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-lg"
              >
                Create Account
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
