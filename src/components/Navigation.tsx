"use client";

import ReactDOM from "react-dom";
import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { cmsConfigQuery, buildWhatsappUrl } from "@/lib/cms-store";
import { useQuery } from "@tanstack/react-query";
import { BRAND } from "@/data/brand";
import { bySlug, universities } from "@/data/universities";
import {
  Building2,
  Calendar,
  Coins,
  Wallet,
  Zap,
  Search,
  CheckSquare,
  Globe2,
  MapPin,
  BookOpen,
  GraduationCap,
  Star,
  Menu as MenuIcon,
  X as CloseIcon,
  ChevronDown,
  ChevronRight,
  WhatsAppIcon,
  FacebookIcon,
  Lock,
  ShieldCheck,
  CheckCircle2,
  Compass,
  Grid,
  User,
  FileText,
  ArrowRight,
} from "@/components/Icons";
import logo from "@/assets/euro-bangla-logo.png";

export interface NavigationConfig {
  showAnnouncementBar?: boolean;
  announcementMessage?: string;
  announcementLinkText?: string;
  announcementLinkUrl?: string;
}

const PRIMARY_NAV = [
  { to: "/deadlines", label: "Deadlines", badge: "Live", badgeColor: "bg-emerald-500" },
  { to: "/cents-seat-tracker", label: "CEnT-S", badge: "Tracker", badgeColor: "bg-rose-500" },
  { to: "/finder", label: "Course Finder", badge: "AI", badgeColor: "bg-blue-500" },
  { to: "/universities", label: "Universities", badge: "", badgeColor: "" },
] as const;

const MEGA_MENU_COLUMNS = {
  "Universities & Funding": [
    {
      to: "/universities",
      label: "47 Public Universities",
      desc: "Campuses, rankings, courses & fees",
      icon: Building2,
      iconColor: "text-amber-500",
      badge: "47+ Unis",
      badgeClass: "bg-amber-50 text-amber-800 border border-amber-200",
    },
    {
      to: "/scholarships",
      label: "DSU Scholarships",
      desc: "100% tuition waiver + €7,500–€8,500/yr",
      icon: Coins,
      iconColor: "text-emerald-500",
      badge: "Full Ride",
      badgeClass: "bg-emerald-50 text-emerald-800 border border-emerald-200",
    },
    {
      to: "/guides/phd-in-italy",
      label: "PhD in Italy (100% Funded)",
      desc: "€1,200–€1,650/mo salary & PNRR calls",
      icon: GraduationCap,
      iconColor: "text-primary",
      badge: "Funded",
      badgeClass: "bg-primary/10 text-primary border border-primary/20",
    },
    {
      to: "/cost-calculator",
      label: "Cost of Living Calculator",
      desc: "Rent, grocery, transport & total budget",
      icon: Wallet,
      iconColor: "text-blue-500",
      badge: "Animated",
      badgeClass: "bg-blue-50 text-blue-800 border border-blue-200",
    },
  ],
  "Admissions & Verification": [
    {
      to: "/guides/declaration-of-value-dov",
      label: "DOV vs CIMEA Legalisation",
      desc: "Consular DoV, attestation & CIMEA",
      icon: FileText,
      iconColor: "text-amber-600",
      badge: "Essential",
      badgeClass: "bg-amber-50 text-amber-800 border border-amber-200",
    },
    {
      to: "/eligibility",
      label: "Academic Eligibility Checker",
      desc: "12-yr schooling GPA & IELTS 6.0",
      icon: CheckCircle2,
      iconColor: "text-rose-500",
      badge: "Check",
      badgeClass: "bg-rose-50 text-rose-800 border border-rose-200",
    },
    {
      to: "/checklist",
      label: "Application Checklist",
      desc: "Document roadmap to visa",
      icon: CheckSquare,
      iconColor: "text-purple-500",
    },
    {
      to: "/erasmus",
      label: "Erasmus+ & EU Exchange",
      desc: "EMJM grants, dual degrees & mobility",
      icon: Globe2,
      iconColor: "text-indigo-500",
      badge: "EU",
      badgeClass: "bg-indigo-50 text-indigo-800 border border-indigo-200",
    },
  ],
  "Explore Italy & Community": [
    {
      to: "/map",
      label: "Interactive Campus Map",
      desc: "47 universities across Italy",
      icon: MapPin,
      iconColor: "text-red-500",
    },
    {
      to: "/cities",
      label: "Browse by City",
      desc: "40+ cities & rental costs",
      icon: Building2,
      iconColor: "text-teal-600",
    },
    {
      to: "/regions",
      label: "Browse by Region",
      desc: "16 regions & DSU agencies",
      icon: Compass,
      iconColor: "text-sky-600",
    },
    {
      to: "/subjects",
      label: "Subjects & Courses",
      desc: "720+ English programmes",
      icon: BookOpen,
      iconColor: "text-primary",
      badge: "720+ Courses",
      badgeClass: "bg-primary/10 text-primary border border-primary/20",
    },
    {
      to: "/reviews",
      label: "Student Reviews",
      desc: "Real experiences & feedback",
      icon: Star,
      iconColor: "text-yellow-500",
    },
    {
      to: "/guides",
      label: "Admissions & Visa Guides",
      desc: "Universitaly, Codice Fiscale, Permesso",
      icon: BookOpen,
      iconColor: "text-amber-500",
    },
    {
      to: "/blog",
      label: "Blog & Admissions News",
      desc: "Latest intake updates & tips",
      icon: FileText,
      iconColor: "text-emerald-600",
    },
  ],
};

const MOBILE_BOTTOM_TABS = [
  { to: "/deadlines", label: "Deadlines", icon: Calendar, badgeText: "Live", badgeColor: "bg-emerald-500" },
  { to: "/cents-seat-tracker", label: "CEnT-S", icon: Zap, badgeText: "LIVE", badgeColor: "bg-rose-500" },
  { to: "/finder", label: "Course Finder", icon: Compass, badgeText: "AI", badgeColor: "bg-blue-500" },
] as const;

export function Navigation({ config }: { config?: NavigationConfig }) {
  const { data: cmsData } = useQuery(cmsConfigQuery);
  const cms = cmsData ?? { branding: { whatsappNumber: BRAND.whatsapp } };
  const location = useLocation();
  const currentPath = location.pathname;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Close menus on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setDropdownOpen(false);
  }, [currentPath]);

  // Track scroll for subtle header shadow
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Escape key and click outside handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setDropdownOpen(true);
  };

  const handleMouseLeave = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setDropdownOpen(false), 180);
  };

  const liveWhatsappUrl = buildWhatsappUrl(cms.branding?.whatsappNumber || BRAND.whatsapp);

  const isPortalRoute = currentPath === "/login" || currentPath.startsWith("/admin") || currentPath.startsWith("/student");

  // Helper to check active state
  const isActiveRoute = (path: string) => currentPath === path || currentPath.startsWith(path + "/");

  return (
    <>
      {/* Announcement Bar */}
      {config?.showAnnouncementBar && (config.announcementMessage || config.announcementLinkText) && (
        <div className="bg-slate-900 text-slate-100 border-b border-slate-800 px-3 py-1.5 text-[11px] sm:text-xs">
          <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
            {config.announcementLinkText && config.announcementLinkUrl && (
              <Link
                to={config.announcementLinkUrl as any}
                className="font-bold text-amber-300 hover:text-amber-200 underline underline-offset-2 inline-flex items-center gap-0.5"
              >
                <span>{config.announcementLinkText}</span>
                <ChevronRight className="h-3 w-3" />
              </Link>
            )}
            <span className="font-medium text-slate-200">{config.announcementMessage}</span>
          </div>
        </div>
      )}

      {/* Header */}
      <header className={`sticky top-0 z-50 transition-all duration-200 ${scrolled ? "shadow-sm" : ""}`}>
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-4 bg-white/90 backdrop-blur-sm border-b border-slate-100">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 font-display text-base font-bold leading-tight text-primary whitespace-nowrap shrink-0" aria-label="Euro-Bangla Home">
            <img src={logo} alt="" width={36} height={36} className="h-8 w-8 sm:h-9 sm:w-9 rounded-xl bg-white object-contain shadow-xs border border-slate-200" />
            <div className="flex flex-col leading-tight hidden sm:block">
              <span className="text-sm font-extrabold tracking-tight text-slate-900">Euro-<span className="text-emerald-600">Bangla</span></span>
              <span className="text-[9px] font-semibold text-slate-500 tracking-tight">Student Helpline</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden xl:flex items-center gap-0.5 text-xs font-semibold min-w-0" aria-label="Main navigation">
            {PRIMARY_NAV.map((item) => {
              const active = isActiveRoute(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all whitespace-nowrap ${
                    active
                      ? "text-primary bg-primary/10 font-extrabold"
                      : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                  }`}
                  aria-current={active ? "page" : undefined}
                >
                  {item.badge && (
                    <span className={`absolute -top-1 -right-1 h-1.5 w-1.5 rounded-full ${item.badgeColor}`} aria-hidden="true" />
                  )}
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {/* Mega Menu Trigger */}
            <div
              ref={dropdownRef}
              className="relative"
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              <button
                type="button"
                onClick={() => setDropdownOpen((v) => !v)}
                className={`group relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  dropdownOpen
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
                }`}
                aria-expanded={dropdownOpen}
                aria-haspopup="true"
                aria-label="More tools and resources"
              >
                <Grid className={`h-3.5 w-3.5 shrink-0 transition-transform duration-300 ${dropdownOpen ? "rotate-90 text-white" : "text-primary"}`} />
                <span>More Tools</span>
                <ChevronDown className={`h-3 w-3 shrink-0 transition-transform duration-300 ${dropdownOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Mega Menu Dropdown */}
              <AnimatePresence>
                {dropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -4, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute left-1/2 -translate-x-1/2 top-full mt-2 z-50 w-[840px] max-w-[94vw] rounded-2xl border border-slate-200 bg-white shadow-xl overflow-hidden"
                    role="menu"
                  >
                    {/* Top accent line */}
                    <div className="h-1 w-full bg-gradient-to-r from-primary via-amber-500 via-rose-500 to-emerald-500" />

                    {/* Header */}
                    <div className="flex items-center justify-between px-6 py-3 border-b border-slate-100 bg-slate-50/50">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                        <span className="text-xs font-extrabold uppercase tracking-wider text-slate-900">Study in Italy Ecosystem</span>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500">47 Universities • 2026/27 Intake</span>
                    </div>

                    {/* Columns */}
                    <div className="p-5 grid grid-cols-3 gap-6">
                      {Object.entries(MEGA_MENU_COLUMNS).map(([columnTitle, items]) => (
                        <div key={columnTitle} className="space-y-1.5">
                          <div className="px-2 pb-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">{columnTitle}</div>
                          {items.map((item) => {
                            const Icon = item.icon;
                            const active = isActiveRoute(item.to);
                            return (
                              <Link
                                key={item.to}
                                to={item.to}
                                onClick={() => setDropdownOpen(false)}
                                className={`group relative flex items-start gap-2.5 rounded-xl p-2 transition-all duration-200 ${
                                  active
                                    ? "bg-primary/5 text-primary border border-primary/20"
                                    : "text-slate-700 hover:bg-slate-50 hover:border-primary/30"
                                } border-transparent`}
                                role="menuitem"
                              >
                                <span className="p-2 rounded-lg bg-slate-50 group-hover:bg-white group-hover:shadow-xs transition-all duration-200 shrink-0">
                                  <Icon className={`h-4 w-4 ${item.iconColor}`} />
                                </span>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between gap-1">
                                    <p className="font-bold text-xs text-slate-900 leading-tight group-hover:text-primary transition-colors truncate">{item.label}</p>
                                    {item.badge && (
                                      <span className={`px-1.5 py-0.2 rounded-full text-[8px] font-extrabold shrink-0 border ${item.badgeClass}`}>{item.badge}</span>
                                    )}
                                  </div>
                                  <p className="text-[10px] text-slate-500 leading-snug line-clamp-1 mt-0.5">{item.desc}</p>
                                </div>
                                <ChevronRight className="h-3 w-3 text-slate-300 group-hover:text-primary group-hover:translate-x-0.5 opacity-0 group-hover:opacity-100 transition-all duration-200 shrink-0 self-center" />
                              </Link>
                            );
                          })}
                        </div>
                      ))}
                    </div>

                    {/* Bottom Assistance Strip */}
                    <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
                      <a
                        href={`${BRAND.whatsappUrl}?text=${encodeURIComponent("Hello! I need free consultation for studying in Italy.")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors group"
                      >
                        <WhatsAppIcon className="h-3.5 w-3.5 text-emerald-600 fill-current group-hover:scale-110 transition-transform" />
                        <span>Questions? WhatsApp Helpline</span>
                        <ChevronRight className="h-3 w-3 group-hover:translate-x-0.5 transition-transform" />
                      </a>
                      <Link
                        to="/login"
                        onClick={() => setDropdownOpen(false)}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-primary transition-colors"
                      >
                        <Lock className="h-3 w-3 text-slate-500" />
                        <span>Portal Login</span>
                        <ChevronRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Desktop CTAs */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap"
              title="Secure Client & Counselor Portal Login"
            >
              <Lock className="h-3.5 w-3.5 text-slate-500 shrink-0" />
              <span>Login</span>
            </Link>

            <Link
              to="/consultation"
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white transition whitespace-nowrap bg-gradient-to-r from-orange-600 to-primary hover:from-orange-700 hover:to-primary/90 shadow-sm hover:shadow-md"
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
              <span>Free Consultation</span>
            </Link>
          </div>

          {/* Mobile Header Actions */}
          <div className="flex items-center gap-2 lg:hidden">
            <a
              href={`${BRAND.whatsappUrl}?text=${encodeURIComponent("Hello! I need assistance with studying in Italy.")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-emerald-500 p-2 text-white shadow-xs flex items-center justify-center min-h-[44px] min-w-[44px]"
              aria-label="Contact WhatsApp Helpline"
            >
              <WhatsAppIcon className="h-4 w-4 fill-current" />
            </a>

            <button
              type="button"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              aria-controls="mobile-menu"
            >
              {mobileMenuOpen ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Progress indicator line */}
        <motion.div
          aria-hidden="true"
          className="mx-auto h-0.5 max-w-7xl bg-gradient-to-r from-primary to-emerald-500 origin-left rounded-full"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      </header>

      {/* Mobile Menu Drawer */}
      <MobileMenuDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        currentPath={currentPath}
        whatsappUrl={liveWhatsappUrl}
      />

      {/* Mobile Bottom Tab Bar */}
      <MobileBottomTabs currentPath={currentPath} onMoreClick={() => setMobileMenuOpen(true)} />
    </>
  );
}

function MobileMenuDrawer({
  open,
  onClose,
  currentPath,
  whatsappUrl,
}: {
  open: boolean;
  onClose: () => void;
  currentPath: string;
  whatsappUrl: string;
}) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!mounted) return null;

  const isActive = (path: string) => currentPath === path || currentPath.startsWith(path + "/");

  return (
    <AnimatePresence>
      {open && createPortal(
        <div
          className="fixed inset-0 z-[100] lg:hidden flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation menu"
          id="mobile-menu"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
            aria-hidden="true"
          />

          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="relative z-10 flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-slate-200 bg-white text-slate-900 shadow-2xl"
          >
            {/* Header */}
            <div className="shrink-0 border-b border-slate-100 bg-white px-4 pt-2.5 pb-3">
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300" />
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-primary">Euro-Bangla</p>
                  <h2 className="text-base font-extrabold tracking-tight text-slate-900">All Tools &amp; Portals</h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close menu"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-2xl border border-slate-100 bg-white text-slate-700 hover:bg-slate-50 transition"
                >
                  <CloseIcon className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-5">
              {/* Portals & Account */}
              <section className="rounded-2xl border border-slate-100 bg-white p-3.5 shadow-sm">
                <p className="px-1 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Portals &amp; Account</p>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/student"
                    onClick={onClose}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-bold transition ${
                      isActive("/student")
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-100 bg-white text-slate-700 hover:border-primary/40"
                    }`}
                  >
                    <User className="h-4 w-4 text-primary" />
                    <span>Student Portal</span>
                  </Link>
                  <Link
                    to="/login"
                    onClick={onClose}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-bold transition ${
                      currentPath === "/login"
                        ? "border-slate-900 bg-slate-900 text-white"
                        : "border-slate-100 bg-white text-slate-700 hover:border-emerald-500/40"
                    }`}
                  >
                    <Lock className="h-4 w-4 text-emerald-600" />
                    <span>Sign In</span>
                  </Link>
                </div>
              </section>

              {/* Admissions & Tools */}
              <section>
                <p className="px-1 pb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Admissions &amp; Tools</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { to: "/universities", label: "Universities", desc: "47 Public Campuses", icon: Building2 },
                    { to: "/deadlines", label: "Live Deadlines", desc: "Intake 2026/27", icon: Calendar },
                    { to: "/cents-seat-tracker", label: "CEnT-S Tracker", desc: "@CASA Live Seats", icon: Zap },
                    { to: "/finder", label: "Course Finder", desc: "AI Curriculum Match", icon: Search },
                    { to: "/eligibility", label: "Eligibility", desc: "GPA & IELTS Check", icon: CheckCircle2 },
                    { to: "/cost-calculator", label: "Cost Calculator", desc: "Tuition & Living", icon: Wallet },
                    { to: "/checklist", label: "14-Step Checklist", desc: "Visa & Arrival", icon: CheckSquare },
                    { to: "/map", label: "Study Map", desc: "Campuses Across Italy", icon: MapPin },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.to);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={onClose}
                        className={`min-h-[56px] flex items-center gap-2.5 rounded-2xl border p-3 transition active:scale-[0.98] ${
                          active
                            ? "border-primary/40 bg-primary/5"
                            : "border-slate-100 bg-white hover:border-primary/30"
                        }`}
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 border border-slate-100 text-primary">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">{item.label}</p>
                          <p className="text-[10px] text-slate-500 truncate">{item.desc}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>

              {/* Scholarships & Guides */}
              <section>
                <p className="px-1 pb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Scholarships &amp; Guides</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { to: "/scholarships", label: "DSU Scholarships", icon: Coins },
                    { to: "/erasmus", label: "Erasmus+", icon: Globe2 },
                    { to: "/blog", label: "Blog & Dossiers", icon: FileText },
                    { to: "/guides", label: "Guides", icon: BookOpen },
                    { to: "/cities", label: "Cities", icon: MapPin },
                    { to: "/regions", label: "Regions", icon: Compass },
                    { to: "/subjects", label: "Subjects", icon: Grid },
                    { to: "/reviews", label: "Student Reviews", icon: Star },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = isActive(item.to);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={onClose}
                        className={`min-h-[44px] flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-bold transition active:scale-[0.98] ${
                          active
                            ? "border-emerald-500/40 bg-emerald-50 text-emerald-800"
                            : "border-slate-100 bg-white text-slate-700 hover:border-slate-200"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0 text-emerald-600" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Sticky Footer CTAs */}
            <div className="shrink-0 border-t border-slate-100 bg-white px-4 pt-3 pb-[calc(0.85rem+env(safe-area-inset-bottom))] space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Link
                  to="/consultation"
                  onClick={onClose}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-primary/90 active:scale-[0.98] transition"
                >
                  <span>Book Free Consultation</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onClose}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-600 active:scale-[0.98] transition"
                >
                  <WhatsAppIcon className="h-4 w-4 fill-current" />
                  <span>WhatsApp Admissions Desk</span>
                </a>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                <span>Dhaka, Bangladesh</span>
                <div className="flex items-center gap-3">
                  <Link to="/privacy-policy" onClick={onClose} className="font-semibold hover:text-slate-900 underline underline-offset-2">Privacy</Link>
                  <Link to="/terms" onClick={onClose} className="font-semibold hover:text-slate-900 underline underline-offset-2">Terms</Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>,
        document.body
      )}
    </AnimatePresence>
  );
}

function MobileBottomTabs({
  currentPath,
  onMoreClick,
}: {
  currentPath: string;
  onMoreClick: () => void;
}) {
  const isActive = (path: string) => currentPath === path || currentPath.startsWith(path + "/");

  return (
    <nav aria-label="Mobile navigation" className="fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t border-slate-200 bg-white/95 backdrop-blur-xl shadow-[0_-8px_30px_rgba(0,0,0,0.08)] px-2 py-1.5">
      <div className="grid grid-cols-4 items-center gap-1">
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = isActive(tab.to);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all duration-300 ${
                active
                  ? "bg-primary/10 text-primary font-extrabold shadow-xs scale-102"
                  : "text-slate-500 hover:text-slate-700 font-semibold hover:bg-slate-50"
              }`}
            >
              <div className="relative text-lg leading-none">
                <Icon className={`h-5 w-5 shrink-0 transition-transform duration-300 ${active ? "scale-110 text-primary" : ""}`} />
                <span className={`absolute -top-1 -right-2 px-1 py-0.2 rounded-full text-[8px] font-black uppercase leading-none tracking-tighter ${active ? "bg-primary text-white" : "bg-slate-100 text-slate-600 border border-slate-200"}`}>
                  {tab.badgeText}
                </span>
              </div>
              <span className={`text-[10px] tracking-tight mt-1 truncate max-w-full ${active ? "font-black" : "font-semibold"}`}>
                {tab.label}
              </span>
              {active && <span className="absolute -bottom-0.5 w-6 h-0.5 rounded-full bg-primary animate-pulse" />}
            </Link>
          );
        })}

        {/* More Button */}
        <button
          type="button"
          aria-expanded={false}
          onClick={onMoreClick}
          className="relative flex flex-col items-center justify-center py-1.5 px-1 rounded-2xl transition-all duration-300 text-slate-500 hover:text-slate-700 font-semibold hover:bg-slate-50"
        >
          <div className="relative text-lg leading-none">
            <MenuIcon className="h-5 w-5 shrink-0" />
          </div>
          <span className="text-[10px] tracking-tight mt-1 truncate max-w-full font-semibold">More</span>
        </button>
      </div>
    </nav>
  );
}

function createPortal(children: React.ReactNode, container: HTMLElement) {
  return ReactDOM.createPortal(children, container);
}