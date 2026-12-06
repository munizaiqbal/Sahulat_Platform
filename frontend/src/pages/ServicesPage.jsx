import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Search, ShieldCheck, Clock, MapPin } from 'lucide-react';
import { apiRequest } from '../services/api.js';
import BookingModal from '../components/BookingModal.jsx';

gsap.registerPlugin(useGSAP);

const CATEGORIES = ['All', 'Home Services', 'Health Appointments', 'Tutoring & Bills'];
const AREAS = [
  'All Areas',
  'Gulshan-e-Iqbal',
  'Clifton',
  'DHA Phase 6',
  'PECHS',
  'Bahadurabad',
  'North Nazimabad',
  'Model Town',
  'Bahria Town',
];

export default function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const gridRef = useRef(null);

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [area, setArea] = useState(searchParams.get('area') || 'All Areas');
  const [page, setPage] = useState(1);

  const [services, setServices] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingService, setBookingService] = useState(null);

  useEffect(() => {
    let active = true;
    async function fetchServices() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        params.set('page', String(page));
        params.set('limit', '9');
        if (search.trim()) params.set('search', search.trim());
        if (category !== 'All') params.set('category', category);
        if (area !== 'All Areas') params.set('area', area);

        const res = await apiRequest(`/services?${params.toString()}`);
        if (!active) return;
        setServices(res.services || []);
        setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
      } catch (err) {
        if (active) setError(err.message || 'Unable to load services.');
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchServices();
    return () => {
      active = false;
    };
  }, [search, category, area, page]);

  useGSAP(
    () => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced || loading || services.length === 0) return;

      gsap.from('.svc-card', {
        y: 18,
        opacity: 0,
        duration: 0.45,
        stagger: 0.06,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      });
    },
    { scope: gridRef, dependencies: [services, loading] }
  );

  const handleCategoryChange = (nextCat) => {
    setCategory(nextCat);
    setPage(1);
    const next = new URLSearchParams(searchParams);
    if (nextCat === 'All') next.delete('category');
    else next.set('category', nextCat);
    setSearchParams(next);
  };

  return (
    <div ref={gridRef} className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)] tracking-tight">
            Sahulat Service Catalog
          </h1>
          <p className="mt-1.5 text-sm sm:text-base text-[var(--text-secondary)]">
            Choose a verified service, inspect open time slots, and book instantly.
          </p>
        </div>
        <div className="text-xs font-semibold text-[var(--brand-accent)] tabular-nums">
          {pagination.total} active services
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="mt-6 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-8 relative">
            <Search
              className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search AC service, doctor visit, plumbing, tutoring..."
              aria-label="Search services"
              className="w-full pl-10 pr-4 py-2.5 text-sm border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-elevated)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/65 transition-colors"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={area}
              onChange={(e) => {
                setArea(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by neighborhood area"
              className="w-full px-3.5 py-2.5 text-sm border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-elevated)] text-[var(--text-primary)]"
            >
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-all duration-150 cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] shadow-2xs'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--brand-soft)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {error && (
        <div className="mt-6 p-4 rounded-xl border border-[var(--state-error)]/30 bg-[var(--bg-surface)] text-sm text-[var(--state-error)]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-72 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : services.length === 0 ? (
        <div className="mt-8 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-10 text-center">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            No matching services found
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Try clearing your search filter or choosing All Areas.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setArea('All Areas');
              setPage(1);
            }}
            className="mt-4 px-4 py-2 text-sm font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-xl hover:bg-[var(--brand-hover)] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {services.map((svc) => (
              <article
                key={svc._id}
                className="svc-card bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl overflow-hidden flex flex-col justify-between hover:border-[var(--brand-accent)]/60 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 group"
              >
                <div>
                  <div className="aspect-[16/9] bg-[var(--bg-elevated)] overflow-hidden border-b border-[var(--border-subtle)]">
                    <img
                      src={svc.imagePath || '/images/service-repair.jpg'}
                      alt={svc.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
                    />
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
                      <span className="font-semibold text-[var(--brand-accent)]">
                        {svc.category}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {svc.durationMinutes} min
                      </span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-[var(--text-primary)] mt-2">
                      {svc.title}
                    </h2>
                    <p className="text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                      {svc.description}
                    </p>
                    <div className="mt-3 flex items-center gap-3 text-xs text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1 text-[var(--state-success)] font-medium">
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Verified providers
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        {svc.areaCoverage?.length || 8} areas
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-4 bg-[var(--bg-elevated)] border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-[11px] text-[var(--text-secondary)]">
                      Base Service Fee
                    </span>
                    <span className="font-mono-tabular text-base font-bold text-[var(--text-primary)]">
                      PKR {svc.basePricePkr.toLocaleString()}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBookingService(svc)}
                    className="px-4 py-2.5 text-xs font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-xl hover:bg-[var(--brand-hover)] active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap"
                  >
                    Select & Book
                  </button>
                </div>
              </article>
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="mt-8 flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-2 text-sm font-medium border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-xl disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <span className="text-sm text-[var(--text-secondary)] tabular-nums">
                Page {pagination.page} of {pagination.pages}
              </span>
              <button
                type="button"
                disabled={page >= pagination.pages}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 text-sm font-medium border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-xl disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}

      {bookingService && (
        <BookingModal
          service={bookingService}
          onClose={() => setBookingService(null)}
          onBooked={() => {
            setBookingService(null);
            navigate('/dashboard/customer');
          }}
        />
      )}
    </div>
  );
}
