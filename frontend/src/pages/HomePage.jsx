import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  ArrowDown,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Search,
  ShieldCheck,
  QrCode,
  Wallet,
} from 'lucide-react';
import { apiRequest } from '../services/api.js';
import { useLanguage } from '../context/LanguageContext.jsx';
import BookingModal from '../components/BookingModal.jsx';

gsap.registerPlugin(ScrollTrigger, useGSAP);

const HELP_PILLARS = [
  {
    id: 'home',
    label: 'Home clarity & repair',
    title: 'Diagnostics, AC servicing, and safe home wiring.',
    description:
      'Are you booking urgent home maintenance? We match your neighborhood with verified electricians, plumbers, and HVAC specialists.',
    bullets: ['split AC & inverter servicing', 'UPS & electrical load checks', 'plumbing leak diagnostics'],
    image: '/images/service-repair.jpg',
    alt: 'Verified technician inspecting a split AC unit',
  },
  {
    id: 'health',
    label: 'Doctor & nursing care',
    title: 'PMDC-registered physicians and nurses at your doorstep.',
    description:
      'Skip clinic waiting rooms for senior family members with scheduled home vitals assessments and post-op nursing visits.',
    bullets: ['home doctor consultations', 'senior vitals & glucose checks', 'prescribed IV & wound care'],
    image: '/images/service-health.jpg',
    alt: 'Physician conducting a home health checkup',
  },
  {
    id: 'tutoring',
    label: 'Maintain learning & bills',
    title: 'Structured home coaching and household utility support.',
    description:
      'Keep O/A-Level students on track with vetted subject tutors and transparent session schedules.',
    bullets: ['O/A-Level math & science', 'weekly parent progress notes', 'conflict-free time slots'],
    image: '/images/service-tutoring.jpg',
    alt: 'Tutor guiding a student at a clean desk',
  },
];

const WORKFLOW_CARDS = [
  {
    title: 'Make live job tracking smooth as breeze',
    subtitle: 'Smart HTTP Polling',
    detail: 'Adaptive 5s-25s polling keeps customers and providers synced on Vercel without WebSockets.',
    accent: 'bg-[var(--bg-surface)] border-[var(--border-subtle)]',
    to: '/track/SH-2026-0001',
  },
  {
    title: 'Idempotent Wallet checkout for households',
    subtitle: 'Sahulat Wallet',
    detail: 'Unique Idempotency-Keys prevent duplicate charges even on unstable mobile connections.',
    accent: 'bg-[var(--brand-soft)] border-[var(--brand-accent)]/35',
    to: '/dashboard/customer',
  },
  {
    title: 'Verified onboarding with document review',
    subtitle: 'Cloudinary + RBAC',
    detail: 'Providers upload CNIC & trade licenses directly to Cloudinary; Admins verify before listing.',
    accent: 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]',
    to: '/services',
  },
];

export default function HomePage() {
  const containerRef = useRef(null);
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trackingQuery, setTrackingQuery] = useState('');
  const [selectedService, setSelectedService] = useState(null);
  const [activeHelpIdx, setActiveHelpIdx] = useState(0);
  const [activeWorkflowIdx, setActiveWorkflowIdx] = useState(0);

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      try {
        const [svcRes, polRes] = await Promise.all([
          apiRequest('/services?limit=4'),
          apiRequest('/services/policies'),
        ]);
        if (!active) return;
        setServices(svcRes.services || []);
        setPolicies(polRes.policies || []);
      } catch {
        // graceful fallback if backend not seeded yet
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  useGSAP(
    () => {
      const select = gsap.utils.selector(containerRef);

      const faqGrid = containerRef.current?.querySelector(".faq-grid");

      if (faqGrid) {
        gsap.context((context) => {
          const playFaq = context.add(null, () => {
            const cards = faqGrid.querySelectorAll(".faq-card");

            gsap.fromTo(
              cards,
              { x: -24, opacity: 0 },
              {
                x: 0,
                opacity: 1,
                duration: 0.65,
                stagger: 0.18,
                ease: "power2.out",
                overwrite: "auto",
                clearProps: "transform,opacity",
              },
            );
          });

          ScrollTrigger.create({
            trigger: faqGrid,
            start: "clamp(top 85%)",
            end: "clamp(center top)",
            onEnter: playFaq,
            onEnterBack: playFaq,
          });
        }, faqGrid);
      }
      
      gsap.from(select(".workflow-grid .workflow-card"), {
        x: -28,
        opacity: 0,
        duration: 0.65,
        stagger: 0.18,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: select(".workflow-grid")[0],
          start: "top 85%",
          end: "center top",
          toggleActions: "restart none restart none",
        },
      });

      const helpHeading = select(".help-heading")[0];
      const helpCard = select(".help-card")[0];
      const householdAbout = select(".household-about")[0];

      gsap
        .timeline({
          scrollTrigger: {
            trigger: helpHeading,
            start: "top 85%",
            end: "bottom 30%",
            toggleActions: "restart none restart none",
          },
        })
        .from(helpHeading, {
          y: 38,
          opacity: 0,
          duration: 0.7,
          ease: "power2.inOut",
        })
        .from(
          select(".help-option"),
          {
            y: -42,
            opacity: 0,
            duration: 0.45,
            stagger: 0.1,
            ease: "power2.out",
          },
          "-=0.35",
        );

      gsap
        .timeline({
          scrollTrigger: {
            trigger: helpCard,
            start: "top 88%",
            end: "bottom 45%",
            toggleActions: "restart none restart none",
          },
        })
        .from(
          helpCard,
          {
            opacity: 0,
            duration: 0.45,
            ease: "power1.out",
          },
          0,
        )
        .from(
          helpCard,
          {
            y: 18,
            duration: 0.85,
            ease: "back.out(1.25)",
          },
          0,
        );

      gsap
        .timeline({
          scrollTrigger: {
            trigger: householdAbout,
            start: "top 85%",
            end: "bottom 45%",
            toggleActions: "restart none restart none",
          },
        })
        .from(select(".household-about-item"), {
          y: 16,
          opacity: 0,
          duration: 0.65,
          stagger: 0.12,
          ease: "power2.out",
        })
        .from(
          select(".household-about-image"),
          {
            y: 20,
            scale: 0.98,
            opacity: 0,
            duration: 0.85,
            ease: "power2.out",
          },
          0.15,
        );

      gsap.from(select(".showcase-grid .showcase-card"), {
        y: 20,
        opacity: 0,
        duration: 0.75,
        stagger: 0.3,
        ease: "back.out(1.2)",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: select(".showcase-grid")[0],
          start: "top 85%",
          end: "bottom 45%",
          toggleActions: "restart none restart none",
        },
      });

      gsap
        .timeline({
          scrollTrigger: {
            trigger: select(".about-sahulat")[0],
            start: "top 85%",
            end: "bottom 45%",
            toggleActions: "restart none restart none",
          },
        })
        .from(".about-title", {
          x: 54,
          opacity: 0,
          duration: 1,
          ease: "power2.inOut",
        })
        .from(
          ".about-description",
          {
            y: 44,
            opacity: 0,
            duration: 0.8,
            ease: "power2.out",
          },
          "-=0.35",
        )
        .fromTo(
          ".about-outline",
          {
            strokeDasharray: "1 1",
            strokeDashoffset: 1,
          },
          {
            strokeDashoffset: 0,
            duration: 1.15,
            ease: "power2.inOut",
          },
          0.2,
        )
        .from(
          ".about-label",
          {
            y: 10,
            opacity: 0,
            duration: 0.4,
            stagger: 0.08,
            ease: "power2.out",
          },
          "0.55",
        );

      const hero = gsap.timeline({
        scrollTrigger: {
          trigger: select(".hero-intro")[0],
          start: "top 85%",
          end: "bottom 45%",
          toggleActions: "restart none restart none",
        },
      });

      hero
        .from(".hero-stagger", {
          y: 40,
          opacity: 0,
          duration: 1,
          stagger: 0.14,
          ease: "power3.out",
        })
        .from(
          ".hero-phone",
          {
            x: 40,
            scale: 0.97,
            opacity: 0,
            duration: 0.8,
            ease: "power3.out",
          },
          0,
        );

      select(".reveal-block").forEach((block) => {
        gsap.from(block, {
          y: 40,
          opacity: 0,
          duration: 0.9,
          ease: "power2.out",
          scrollTrigger: {
            trigger: block,
            start: "top 85%",
            end: "bottom 45%",
            toggleActions: "restart none restart none",
          },
        });
      });
    },
    { scope: containerRef },
  );

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const cleaned = trackingQuery.trim().toUpperCase();
    navigate(cleaned ? `/track/${encodeURIComponent(cleaned)}` : '/track');
  };

  const activeHelp = HELP_PILLARS[activeHelpIdx];

  return (
    <div ref={containerRef} className="overflow-x-clip">
      {/* HERO SECTION */}
      <section className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 lg:pt-12 lg:pb-20">
        <div
          className="pointer-events-none absolute -top-10 right-0 w-[420px] h-[420px] rounded-full bg-[#3D5A36]/12 dark:bg-[#95D582]/14 blur-[110px]"
          aria-hidden="true"
        />

        <div className="hero-intro relative grid grid-cols-1 md:grid-cols-12 gap-10 items-center pb-10 border-b border-[var(--border-subtle)]">
          {/* Left Hero Typography */}
          <div className="md:col-span-6 space-y-7">
            <p className="hero-stagger text-xs font-medium text-[var(--text-secondary)]">
              Sahulat Platform ·{" "}
              <span className="font-urdu text-sm text-[var(--text-primary)]">
                سہولت
              </span>{" "}
            </p>

            <h1
              dir={lang === "ur" ? "rtl" : "ltr"}
              className={`hero-stagger font-display font-bold tracking-[-0.03em] text-[var(--text-primary)] text-balance ${
                lang === "ur"
                  ? "font-urdu text-4xl sm:text-5xl"
                  : "text-[clamp(2.4rem,4.5vw,4rem)] leading-[1.04]"
              }`}
            >
              {t.heroTitle}
            </h1>

            <div className="hero-stagger flex items-start gap-4 max-w-md pt-2">
              <a
                href="#featured-projects"
                aria-label="Scroll to services"
                className="mt-1 text-[var(--text-secondary)] hover:text-[var(--brand-accent)] transition-colors shrink-0"
              >
                <ArrowDown className="w-4 h-4" aria-hidden="true" />
              </a>
              <p
                dir={lang === "ur" ? "rtl" : "ltr"}
                className="text-sm text-[var(--text-secondary)] leading-relaxed"
              >
                {t.heroSub}
              </p>
            </div>

            <div className="hero-stagger flex flex-wrap items-center gap-3.5">
              <Link
                to="/services"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[var(--brand-primary-fg)] bg-[var(--brand-primary)] rounded-xl hover:bg-[var(--brand-hover)] active:scale-[0.99] transition-all whitespace-nowrap"
              >
                <span>{t.browseCta}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <form
                onSubmit={handleTrackSubmit}
                className="flex items-center gap-2"
              >
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={trackingQuery}
                    onChange={(e) => setTrackingQuery(e.target.value)}
                    placeholder="SH-2026-0001"
                    aria-label="Track booking number"
                    className="w-40 sm:w-44 pl-8 pr-3 py-2.5 text-xs font-mono-tabular bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-xl text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/65 focus:border-[var(--brand-accent)]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-xl hover:border-[var(--brand-accent)] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Track
                </button>
              </form>
            </div>
          </div>

          {/* Right Hero Phone/Service Showcase Frame */}
          <div className="hidden md:col-span-6 hero-phone md:flex justify-center md:justify-end">
            <div className="w-full max-w-[340px] rounded-[28px] border border-[#2A3327] bg-[#141B12] dark:bg-[#171C17] p-3 shadow-2xl">
              <div className="rounded-[20px] overflow-hidden bg-white text-[#141B12]">
                <div className="aspect-[16/10] overflow-hidden">
                  <img
                    src="/images/hero-sahulat.jpg"
                    alt="Sahulat verified service specialist with homeowner"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-tabular font-semibold text-[#2F4829]">
                      SH-2026-0001
                    </span>
                    <span className="font-semibold text-[#2F4829] inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      Verified
                    </span>
                  </div>
                  <div>
                    <p className="font-display text-base font-bold text-[#141B12]">
                      Split AC Master Service
                    </p>
                    <p className="text-xs text-[#4A5547] mt-0.5">
                      Gulshan-e-Iqbal · 09:00 - 11:00
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#E3E7E1] flex items-center justify-between">
                    <span className="font-mono-tabular text-sm font-bold text-[#141B12]">
                      PKR 2,500
                    </span>
                    <Link
                      to="/services"
                      className="text-xs font-semibold text-[#2F4829] hover:underline"
                    >
                      Book Visit →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* "What is Sahulat?" + Geometric Infinity Diagram */}
        <div className="about-sahulat  mt-20 grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
          <div className="md:col-span-5">
            <h2 className="about-title font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              What is Sahulat?
            </h2>
            <p className="about-description mt-3 text-sm text-[var(--text-secondary)] leading-relaxed">
              Everyday home repairs, doctor appointments, and tutoring in
              Pakistan often lack verified credentials, fixed arrival slots, and
              payment accountability. Sahulat unifies every step in one
              transparent platform.
            </p>
          </div>

          <div className="md:col-span-7 flex items-center justify-center">
            <div className="relative w-full  py-6">
              <svg
                viewBox="0 0 520 180"
                fill="none"
                className="w-full h-auto about-outline"
                aria-hidden="true"
              >
                <path
                  d="M140 25C82 25 40 56 40 90C40 124 82 155 140 155C205 155 245 108 260 90C275 72 315 25 380 25C438 25 480 56 480 90C480 124 438 155 380 155C315 155 275 108 260 90C245 72 205 25 140 25Z"
                  stroke="var(--brand-accent)"
                  strokeWidth="1.6"
                />
              </svg>
              <div className="absolute inset-0 grid grid-cols-2 items-center text-center px-8 sm:px-14">
                <p className="text-xs about-label sm:text-sm font-medium text-[var(--text-primary)] px-4">
                  CNIC & license verified specialists
                </p>
                <p className="text-xs about-label sm:text-sm font-medium text-[var(--text-primary)] px-4">
                  Live smart tracking & Wallet pay
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED SERVICES & WALLET BENTO GRID */}
      <section
        id="featured-projects"
        className="reveal-block max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-[var(--border-subtle)]"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight">
            Services & Wallet
          </h2>
          <Link
            to="/services"
            className="text-sm font-semibold text-[var(--brand-accent)] hover:underline inline-flex items-center gap-1.5"
          >
            <span>Browse all services</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="showcase-grid grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Top-Left: Olive Green Showcase Card */}
          <div className="showcase-card md:col-span-6 rounded-2xl bg-[#2F4829] dark:bg-[#1B2B18] border border-[#3D5A36]/40 dark:border-[#95D582]/25 p-6 sm:p-8 flex flex-col justify-between min-h-[340px] hover:-translate-y-0.5">
            <div className="flex items-center justify-between text-xs font-medium text-[#E4ECE0]">
              <span>Home Services</span>
              <span className="font-mono-tabular">09:00 - 18:00 Slots</span>
            </div>
            <div className="my-5 rounded-xl overflow-hidden border border-white/20 bg-[#111411] aspect-[16/9]">
              <img
                src="/images/service-repair.jpg"
                alt="Verified technician repairing split AC"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex items-center justify-between gap-4 text-white">
              <div>
                <h3 className="font-display text-xl font-bold">
                  Home Maintenance & AC
                </h3>
                <p className="text-xs text-[#E4ECE0] mt-0.5">
                  Conflict-free arrival calendar + live tracking
                </p>
              </div>
              <Link
                to="/services?category=Home%20Services"
                className="px-4 py-2 text-xs font-semibold bg-[#111411] text-white dark:bg-[#95D582] dark:text-[#090B09] rounded-lg hover:opacity-90 whitespace-nowrap"
              >
                Explore
              </Link>
            </div>
          </div>

          {/* Top-Right: Crisp Light Wallet Card */}
          <div className="showcase-card md:col-span-6 rounded-2xl bg-[#EEF2EB] dark:bg-[#E8EDE5] text-[#141B12] border border-[#D8DFD4] p-6 sm:p-8 flex flex-col justify-between min-h-[340px] hover:-translate-y-0.5 ">
            <div className="flex items-center justify-between text-xs font-semibold text-[#2F4829]">
              <span className="inline-flex items-center gap-1.5">
                <Wallet className="w-4 h-4" aria-hidden="true" />
                Sahulat Wallet UI
              </span>
              <span className="font-mono-tabular">Idempotency Protected</span>
            </div>

            <div className="my-5 bg-white border border-[#D4DDD0] rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-xs text-[#4A5547]">Available Balance</p>
                  <p className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#141B12] mt-0.5">
                    PKR 18,500
                  </p>
                </div>
                <span className="text-xs font-semibold text-[#2F4829]">
                  Retry-Safe
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs text-[#141B12]">
                <div className="p-2.5 rounded-lg bg-[#F6F7F4] border border-[#D8DFD4] font-medium">
                  JazzCash Sim
                </div>
                <div className="p-2.5 rounded-lg bg-[#F6F7F4] border border-[#D8DFD4] font-medium">
                  Easypaisa Sim
                </div>
                <div className="p-2.5 rounded-lg bg-[#F6F7F4] border border-[#D8DFD4] font-medium">
                  Bank Transfer
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <p className="text-xs text-[#4A5547]">
                Pay from Wallet with printable receipt & scannable QR tracker.
              </p>
              <Link
                to="/login"
                className="px-4 py-2 text-xs font-semibold bg-[#2F4829] text-white rounded-lg hover:bg-[#23371E] whitespace-nowrap"
              >
                Open Wallet
              </Link>
            </div>
          </div>

          {/* Bottom-Left: Live MongoDB Service Cards */}
          <div className="showcase-card md:col-span-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Bookable Services
                </h3>
                <span className="text-xs text-[var(--text-secondary)]">
                  Live from MongoDB
                </span>
              </div>

              {loading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-16 rounded-xl bg-[var(--bg-elevated)] animate-pulse"
                    />
                  ))}
                </div>
              ) : services.length > 0 ? (
                <div className="space-y-3">
                  {services.map((svc) => (
                    <div
                      key={svc._id}
                      className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--brand-accent)]/60 transition-colors flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {lang === "ur" && svc.titleUrdu
                            ? svc.titleUrdu
                            : svc.title}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                          {svc.category} · {svc.durationMinutes} min
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono-tabular text-xs font-bold text-[var(--brand-accent)]">
                          PKR {svc.basePricePkr.toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedService(svc)}
                          className="px-3 py-1.5 text-xs font-semibold bg-[var(--brand-primary)] text-[var(--brand-primary-fg)] rounded-lg hover:bg-[var(--brand-hover)] cursor-pointer"
                        >
                          Book
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--text-secondary)] py-4">
                  Seed MongoDB (`npm run seed`) or browse the catalog to book
                  verified services.
                </p>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>How we track every booking from request to completion</span>
              <Link
                to="/services"
                className="text-[var(--brand-accent)] font-semibold hover:underline"
              >
                Full catalog →
              </Link>
            </div>
          </div>

          {/* Bottom-Right: Deep Olive Gradient QR Tracker Showcase */}
          <div className="showcase-card md:col-span-6 rounded-2xl bg-gradient-to-br from-[#23371E] via-[#2F4829] to-[#3D5A36] dark:from-[#121D11] dark:via-[#1B2D19] dark:to-[#274023] border border-[#3D5A36]/40 dark:border-[#95D582]/30 p-6 sm:p-8 flex flex-col justify-between text-white">
            <div className="flex items-center justify-between text-xs text-[#E4ECE0]">
              <span>Public Tracking + QR</span>
              <QrCode className="w-5 h-5 text-[#C3E8B5]" aria-hidden="true" />
            </div>

            <div className="my-8 text-center space-y-2">
              <p className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
                sahulat<span className="text-[#C3E8B5]">track</span>
              </p>
              <p className="text-xs sm:text-sm text-[#E4ECE0]/90 max-w-sm mx-auto">
                Every receipt generates a QR code opening a live status timeline
                without exposing private household addresses.
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 pt-4 border-t border-white/15">
              <span className="font-mono-tabular text-xs text-[#E4ECE0]">
                Sample: SH-2026-0001
              </span>
              <Link
                to="/track/SH-2026-0001"
                className="px-4 py-2 text-xs font-semibold bg-white text-[#141B12] rounded-lg hover:bg-[#E4ECE0] transition-colors whitespace-nowrap"
              >
                Open Live Tracker
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* HOW WE CAN HELP + ABOUT */}
      <section className="relative  max-w-[1280px]  mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-[var(--border-subtle)]">
        <div
          className="pointer-events-none absolute top-10 -left-24 w-[320px] h-[320px] rounded-full bg-[#3D5A36]/12 dark:bg-[#95D582]/14 blur-[100px]"
          aria-hidden="true"
        />

        <h2 className="help-heading font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)] tracking-tight mb-12">
          How we can help households
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start pb-8 border-b border-[var(--border-subtle)]">
          {/* Left Interactive List */}
          <div className="md:col-span-4 space-y-4">
            {HELP_PILLARS.map((pillar, idx) => {
              const active = idx === activeHelpIdx;
              return (
                <button
                  type="button"
                  key={pillar.id}
                  onClick={() => setActiveHelpIdx(idx)}
                  className={`help-option block w-full text-left font-display text-lg sm:text-xl font-semibold transition-colors cursor-pointer ${
                    active
                      ? "text-[var(--text-primary)] underline decoration-[var(--brand-accent)] underline-offset-8"
                      : "text-[var(--text-secondary)]/70 hover:text-[var(--text-primary)]"
                  }`}
                >
                  {pillar.label}
                </button>
              );
            })}
          </div>

          {/* Right Content Card */}
          <div className="help-card md:col-span-8 w-full min-w-0 rounded-2xl bg-gradient-to-br from-[#23371E] via-[#2F4829] to-[#3D5A36] dark:from-[#121D11] dark:via-[#1B2D19] dark:to-[#274023] border border-[#3D5A36]/40 dark:border-[#95D582]/30">
            <div className="w-full min-h-[320px] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-2 min-h-[320px]">
                {/* Image */}
                <div className="relative min-h-[240px] md:min-h-full">
                  <img
                    src={activeHelp.image}
                    alt={activeHelp.alt}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                </div>

                {/* Content */}
                <div className="flex flex-col justify-center p-6 lg:p-8 bg-[#2F4829]/50">
                  <p className="text-base sm:text-lg lg:text-xl font-semibold leading-tight  text-[var(--text-primary)]">
                    {activeHelp.description}
                  </p>

                  <div className="my-5 h-px bg-[var(--border-subtle)]" />

                  <ul className="space-y-4">
                    {activeHelp.bullets.map((b) => (
                      <li
                        key={b}
                        className="flex items-start gap-3 text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]"
                      >
                        <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-[var(--brand-accent)]" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Staggered About Section */}

        <div className=" household-about mt-24 grid grid-cols-1 md:grid-cols-12  gap-8 items-center">
          {/* About Content */}
          <div className="w-full min-w-0 md:col-span-6  space-y-4">
            <h2 className="household-about-item font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
              About
            </h2>

            <p className="household-about-item text-sm text-[var(--text-secondary)] leading-relaxed w-full">
              Sahulat is built as an everyday household services platform for
              Pakistan. Customers book verified home repairs and medical visits,
              providers manage arrival slots and live job progress, and admins
              audit credentials and marketplace revenue.
            </p>

            <Link
              to="/register"
              className="household-about-item inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-accent)] hover:underline transition-colors"
            >
              <span>Join as Customer or Provider</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Image */}
          <div className="household-about-image w-full min-w-0 md:col-span-6 flex lg:justify-end">
            <div className="w-full max-w-md lg:max-w-none aspect-[4/3] rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <img
                src="/images/service-tutoring.jpg"
                alt="Sahulat home tutoring specialist"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* PLATFORM WORKFLOWS & POLICIES */}
      <section className=" max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-[var(--border-subtle)]">
        <div className="flex items-center justify-between gap-4 mb-8">
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
            Platform workflows
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setActiveWorkflowIdx(
                  (prev) =>
                    (prev - 1 + WORKFLOW_CARDS.length) % WORKFLOW_CARDS.length,
                )
              }
              className="w-9 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] inline-flex items-center justify-center hover:border-[var(--brand-accent)] cursor-pointer"
              aria-label="Previous workflow"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() =>
                setActiveWorkflowIdx(
                  (prev) => (prev + 1) % WORKFLOW_CARDS.length,
                )
              }
              className="w-9 h-9 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] inline-flex items-center justify-center hover:border-[var(--brand-accent)] cursor-pointer"
              aria-label="Next workflow"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="workflow-grid grid grid-cols-1 md:grid-cols-3 gap-5">
          {WORKFLOW_CARDS.map((card, idx) => (
            <Link
              key={card.subtitle}
              to={card.to}
              className={`workflow-card rounded-2xl border p-6 flex flex-col justify-between min-h-[210px]  duration-200 hover:-translate-y-0.5 ${
                card.accent
              } ${activeWorkflowIdx === idx ? "ring-1 ring-[var(--brand-accent)]" : ""}`}
            >
              <div>
                <span className="text-xs font-semibold text-[var(--brand-accent)]">
                  {card.subtitle}
                </span>
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)] mt-2">
                  {card.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
                  {card.detail}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[var(--text-primary)]">
                Open <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>

        {/* Policies FAQ */}
        <div className="mt-16 pt-12 border-t border-[var(--border-subtle)]">
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] mb-6">
            {t.faqTitle}
          </h2>
          <div className=" faq-grid grid grid-cols-1 md:grid-cols-3 gap-5">
            {(policies.length > 0
              ? policies
              : [
                  {
                    _id: "f1",
                    category: "Trust & Safety",
                    question: "How are providers verified?",
                    answer:
                      "Providers upload CNIC and trade licenses via encrypted upload; Admins verify each profile before listing.",
                  },
                  {
                    _id: "f2",
                    category: "Payments",
                    question: "How does Sahulat Wallet prevent double charges?",
                    answer:
                      "Every checkout sends a unique Idempotency-Key so retries return the original receipt without charging twice.",
                  },
                  {
                    _id: "f3",
                    category: "Tracking",
                    question: "Are status timestamps editable?",
                    answer:
                      "No. Every status transition appends an immutable timestamped record to the booking history.",
                  },
                ]
            ).map((faq) => (
              <div
                key={faq._id}
                className="faq-card bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6"
              >
                <span className="text-xs font-semibold text-[var(--brand-accent)]">
                  {faq.category}
                </span>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)] mt-2">
                  {lang === "ur" && faq.questionUrdu
                    ? faq.questionUrdu
                    : faq.question}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-2 leading-relaxed">
                  {lang === "ur" && faq.answerUrdu
                    ? faq.answerUrdu
                    : faq.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {selectedService && (
        <BookingModal
          service={selectedService}
          onClose={() => setSelectedService(null)}
          onBooked={() => {
            setSelectedService(null);
            navigate("/dashboard/customer");
          }}
        />
      )}
    </div>
  );
}
