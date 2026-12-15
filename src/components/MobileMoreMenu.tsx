import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { BRAND } from "@/data/brand";
import {
  Building2,
  Calendar,
  Zap,
  Search,
  CheckCircle2,
  Wallet,
  CheckSquare,
  MapPin,
  Coins,
  Globe2,
  FileText,
  BookOpen,
  Compass,
  Grid,
  Star,
  User,
  Lock,
  ArrowRight,
  WhatsAppIcon,
  X as CloseIcon,
} from "@/components/Icons";

export interface MobileMoreMenuProps {
  open: boolean;
  onClose: () => void;
  currentPath: string;
  whatsappUrl?: string;
}

const ADMISSIONS_TOOLS = [
  { to: "/universities", label: "Universities", desc: "47 Public Campuses", icon: Building2 },
  { to: "/deadlines", label: "Live Deadlines", desc: "Intake 2026/27", icon: Calendar },
  { to: "/cents-seat-tracker", label: "CEnT-S Tracker", desc: "@CASA Live Seats", icon: Zap },
  { to: "/finder", label: "Course Finder", desc: "AI Curriculum Match", icon: Search },
  { to: "/eligibility", label: "Eligibility", desc: "GPA & IELTS Check", icon: CheckCircle2 },
  { to: "/cost-calculator", label: "Cost Calculator", desc: "Tuition & Living", icon: Wallet },
  { to: "/checklist", label: "14-Step Checklist", desc: "Visa & Arrival", icon: CheckSquare },
  { to: "/map", label: "Study Map", desc: "Campuses Across Italy", icon: MapPin },
] as const;

const SCHOLARSHIPS_GUIDES = [
  { to: "/scholarships", label: "DSU Scholarships", icon: Coins },
  { to: "/erasmus", label: "Erasmus+", icon: Globe2 },
  { to: "/blog", label: "Blog & Dossiers", icon: FileText },
  { to: "/guides", label: "Guides", icon: BookOpen },
  { to: "/cities", label: "Cities", icon: MapPin },
  { to: "/regions", label: "Regions", icon: Compass },
  { to: "/subjects", label: "Subjects", icon: Grid },
  { to: "/reviews", label: "Student Reviews", icon: Star },
] as const;

export function MobileMoreMenu({
  open,
  onClose,
  currentPath,
  whatsappUrl,
}: MobileMoreMenuProps) {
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

  if (!mounted || typeof document === "undefined") return null;

  const waHref =
    whatsappUrl ||
    `${BRAND.whatsappUrl}?text=${encodeURIComponent(
      "Hello! I would like a consultation about studying in Italy."
    )}`;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-[100] lg:hidden flex flex-col justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Menu"
        >
          {/* Frosted Dark Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Bottom Sheet Drawer */}
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="relative z-10 flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-slate-900/10 bg-[#FAF9F6] text-[#111827] shadow-2xl"
          >
            {/* Top Drag Handle & Header */}
            <div className="shrink-0 border-b border-slate-900/10 bg-[#FAF9F6] px-4 pt-2.5 pb-3">
              <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-300" />
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#D96B27]">
                    Euro-Bangla Directory
                  </p>
                  <h2 className="text-base font-extrabold tracking-tight text-[#111827]">
                    Explore All Tools &amp; Portals
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close menu"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-2xl border border-slate-900/10 bg-white text-[#111827] hover:bg-slate-50 active:scale-95 transition"
                >
                  <CloseIcon className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 space-y-5">
              {/* 1. Portals & Account (Top Highlight Card) */}
              <section className="rounded-3xl border border-slate-900/10 bg-white p-3.5 shadow-xs">
                <p className="px-1 pb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Portals &amp; Account
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/student"
                    onClick={onClose}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-bold transition ${
                      currentPath.startsWith("/student")
                        ? "border-[#111827] bg-[#111827] text-white"
                        : "border-slate-900/10 bg-[#FAF9F6] text-[#111827] hover:border-[#D96B27]/40"
                    }`}
                  >
                    <User className="h-4 w-4 text-[#D96B27]" />
                    <span>Student Portal</span>
                  </Link>
                  <Link
                    to="/login"
                    onClick={onClose}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-bold transition ${
                      currentPath === "/login"
                        ? "border-[#111827] bg-[#111827] text-white"
                        : "border-slate-900/10 bg-[#FAF9F6] text-[#111827] hover:border-[#10B981]/40"
                    }`}
                  >
                    <Lock className="h-4 w-4 text-[#10B981]" />
                    <span>Sign In</span>
                  </Link>
                </div>
              </section>

              {/* 2. Admissions & Tools (2-Column Icon Grid) */}
              <section>
                <p className="px-1 pb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Admissions &amp; Tools
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  {ADMISSIONS_TOOLS.map((item) => {
                    const Icon = item.icon;
                    const active =
                      currentPath === item.to || currentPath.startsWith(item.to + "/");
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={onClose}
                        className={`min-h-[56px] flex items-center gap-2.5 rounded-2xl border p-3 transition active:scale-[0.98] ${
                          active
                            ? "border-[#D96B27]/40 bg-[#D96B27]/[0.07]"
                            : "border-slate-900/10 bg-white hover:border-[#D96B27]/30"
                        }`}
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FAF9F6] border border-slate-900/5 text-[#D96B27]">
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-[#111827] truncate">
                            {item.label}
                          </p>
                          <p className="text-[10px] text-slate-500 truncate">{item.desc}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>

              {/* 3. Scholarships & Guides (2-Column Compact Links) */}
              <section>
                <p className="px-1 pb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Scholarships &amp; Guides
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {SCHOLARSHIPS_GUIDES.map((item) => {
                    const Icon = item.icon;
                    const active =
                      currentPath === item.to || currentPath.startsWith(item.to + "/");
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={onClose}
                        className={`min-h-[44px] flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-bold transition active:scale-[0.98] ${
                          active
                            ? "border-[#10B981]/40 bg-[#10B981]/10 text-[#065F46]"
                            : "border-slate-900/10 bg-white text-[#111827] hover:border-slate-300"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0 text-[#10B981]" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* 4. Sticky Sheet Footer */}
            <div className="shrink-0 border-t border-slate-900/10 bg-white px-4 pt-3 pb-[calc(0.85rem+env(safe-area-inset-bottom))] space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <Link
                  to="/consultation"
                  onClick={onClose}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D96B27] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#c25a1e] active:scale-[0.98] transition"
                >
                  <span>Talk to an adviser</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onClose}
                  className="min-h-[44px] w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#10B981] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-600 active:scale-[0.98] transition"
                >
                  <WhatsAppIcon className="h-4 w-4 fill-current" />
                  <span>WhatsApp Admissions Desk</span>
                </a>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-0.5">
                <span>Dhaka, Bangladesh</span>
                <div className="flex items-center gap-3">
                  <Link
                    to="/privacy-policy"
                    onClick={onClose}
                    className="font-semibold hover:text-[#111827] underline underline-offset-2"
                  >
                    Privacy
                  </Link>
                  <Link
                    to="/terms"
                    onClick={onClose}
                    className="font-semibold hover:text-[#111827] underline underline-offset-2"
                  >
                    Terms
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
