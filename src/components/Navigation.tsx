"use client";

import { createPortal } from "react-dom";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { AnimatePresence, motion } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import { cmsConfigQuery, buildWhatsappUrl } from "@/lib/cms-store";
import { BRAND } from "@/data/brand";
import {
  EXPLORE_GROUPS,
  MOBILE_TABS,
  PRIMARY_NAV,
  isActivePath,
} from "@/lib/navigation";
import {
  Menu as MenuIcon,
  X as CloseIcon,
  ChevronDown,
  ChevronRight,
  WhatsAppIcon,
  Lock,
  User,
} from "@/components/Icons";
import logo from "@/assets/euro-bangla-logo.png";

export interface NavigationConfig {
  showAnnouncementBar?: boolean;
  announcementMessage?: string;
  announcementLinkText?: string;
  announcementLinkUrl?: string;
}

/** Scroll distance after which the desktop bar settles into a floating pill (RIVA pattern). */
const SCROLL_MORPH_THRESHOLD = 24;
const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;
const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]";

const EXPLORE_PATHS = EXPLORE_GROUPS.flatMap((g) => g.items.map((i) => i.to));

function canHover() {
  return typeof window !== "undefined" && window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
}

function LiveDot({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--success,#047857)] ${className}`}
    />
  );
}

export function Navigation({ config }: { config?: NavigationConfig }) {
  const { data: cmsData } = useQuery(cmsConfigQuery);
  const whatsappNumber = cmsData?.branding?.whatsappNumber || BRAND.whatsapp;
  const currentPath = useLocation().pathname;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const exploreTriggerRef = useRef<HTMLButtonElement | null>(null);
  const explorePanelRef = useRef<HTMLDivElement | null>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const explorePanelId = useId();

  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);

  // Close overlays on route change.
  useEffect(() => {
    setMobileMenuOpen(false);
    setExploreOpen(false);
  }, [currentPath]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_MORPH_THRESHOLD);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Explore disclosure: Escape returns focus to the trigger; outside click or focus closes it.
  useEffect(() => {
    if (!exploreOpen) return;
    const inside = (node: EventTarget | null) =>
      node instanceof Node &&
      (exploreTriggerRef.current?.contains(node) || explorePanelRef.current?.contains(node));
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExploreOpen(false);
        exploreTriggerRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!inside(e.target)) setExploreOpen(false);
    };
    const onFocusIn = (e: FocusEvent) => {
      if (!inside(e.target)) setExploreOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [exploreOpen]);

  useEffect(() => () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
  }, []);

  const openOnHover = () => {
    if (!canHover()) return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setExploreOpen(true), 80);
  };
  const closeOnHoverLeave = () => {
    if (!canHover()) return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setExploreOpen(false), 200);
  };

  const exploreActive = EXPLORE_PATHS.some((p) => isActivePath(currentPath, p));
  const helpUrl = buildWhatsappUrl(whatsappNumber, "Hello! I need guidance for studying in Italy.");

  const showAnnouncement =
    config?.showAnnouncementBar && (config.announcementMessage || config.announcementLinkText);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[200] focus:rounded-full focus:bg-[var(--surface)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--foreground)] focus:shadow-soft focus:outline-2 focus:outline-[var(--focus-ring)]"
      >
        Skip to content
      </a>

      {showAnnouncement && (
        <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2 text-xs text-[var(--foreground)]">
          <div className="mx-auto flex max-w-[80rem] flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
            {config?.announcementMessage && (
              <span className="font-medium text-[var(--muted-foreground)]">{config.announcementMessage}</span>
            )}
            {config?.announcementLinkText && config.announcementLinkUrl && (
              <Link
                to={config.announcementLinkUrl as never}
                className={`inline-flex items-center gap-0.5 rounded font-semibold text-[var(--primary-text)] underline decoration-[var(--primary-text)]/35 underline-offset-[3px] hover:decoration-[var(--primary-text)] ${FOCUS_RING}`}
              >
                {config.announcementLinkText}
                <ChevronRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      )}

      <header
        data-scrolled={scrolled}
        className="group sticky top-0 z-50 border-b border-[var(--border-subtle)] bg-[var(--background)]/95 backdrop-blur-md transition-[background-color,border-color,padding,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none max-lg:data-[scrolled=true]:shadow-[0_1px_14px_-6px_rgba(17,24,39,0.18)] lg:data-[scrolled=true]:border-transparent lg:data-[scrolled=true]:bg-transparent lg:data-[scrolled=true]:px-4 lg:data-[scrolled=true]:pt-2.5 lg:data-[scrolled=true]:backdrop-blur-none"
      >
        <div className="relative mx-auto flex h-[60px] max-w-[80rem] items-center gap-3 border border-transparent px-4 transition-[height,border-radius,background-color,border-color,box-shadow,padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:px-6 lg:h-16 lg:group-data-[scrolled=true]:h-[54px] lg:group-data-[scrolled=true]:rounded-full lg:group-data-[scrolled=true]:border-[var(--border-subtle)] lg:group-data-[scrolled=true]:bg-white/90 lg:group-data-[scrolled=true]:pl-3 lg:group-data-[scrolled=true]:pr-2 lg:group-data-[scrolled=true]:shadow-soft lg:group-data-[scrolled=true]:backdrop-blur-xl">
          {/* Brand */}
          <Link
            to="/"
            className={`flex shrink-0 items-center gap-2.5 rounded-full ${FOCUS_RING}`}
            aria-label="Euro-Bangla Student Helpline, home"
          >
            <img
              src={logo}
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 rounded-full border border-[var(--border-subtle)] bg-white object-contain"
            />
            <span className="flex flex-col leading-none">
              <span className="font-display text-[15px] font-bold tracking-tight text-[var(--foreground)]">Euro-Bangla</span>
              <span className="mt-1 text-[11px] font-medium text-[var(--muted-foreground)]">Student Helpline</span>
            </span>
          </Link>

          {/* Desktop links */}
          <nav aria-label="Main" className="ml-auto hidden items-center gap-1 lg:flex">
            {PRIMARY_NAV.map((item) => {
              const active = isActivePath(currentPath, item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? "page" : undefined}
                  className={`relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-2 text-sm transition-colors ${FOCUS_RING} ${
                    active
                      ? "font-semibold text-[var(--foreground)]"
                      : "font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
                  }`}
                >
                  {item.label}
                  {item.live && <LiveDot />}
                  {item.live && <span className="sr-only">(live data)</span>}
                  {active && (
                    <motion.span
                      layoutId="nav-active-underline"
                      aria-hidden="true"
                      className="absolute inset-x-3 bottom-0.5 h-0.5 rounded-full bg-[var(--primary)]"
                      transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
                    />
                  )}
                </Link>
              );
            })}

            <button
              ref={exploreTriggerRef}
              type="button"
              aria-expanded={exploreOpen}
              aria-controls={exploreOpen ? explorePanelId : undefined}
              onClick={() => setExploreOpen((v) => !v)}
              onMouseEnter={openOnHover}
              onMouseLeave={closeOnHoverLeave}
              className={`relative inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-3 py-2 text-sm transition-colors ${FOCUS_RING} ${
                exploreOpen || exploreActive
                  ? "font-semibold text-[var(--foreground)]"
                  : "font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)]"
              } ${exploreOpen ? "bg-[var(--surface-subtle)]" : ""}`}
            >
              Explore
              <ChevronDown
                aria-hidden="true"
                className={`h-3.5 w-3.5 transition-transform duration-200 motion-reduce:transition-none ${exploreOpen ? "rotate-180" : ""}`}
              />
              {exploreActive && !exploreOpen && (
                <motion.span
                  layoutId="nav-active-underline"
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0.5 h-0.5 rounded-full bg-[var(--primary)]"
                  transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
                />
              )}
            </button>

            {/* Explore panel (desktop) */}
            <AnimatePresence>
              {exploreOpen && (
                <motion.div
                  ref={explorePanelRef}
                  id={explorePanelId}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: EASE_EDITORIAL }}
                  onMouseEnter={openOnHover}
                  onMouseLeave={closeOnHoverLeave}
                  className="absolute inset-x-4 top-full z-50 mx-auto mt-2 hidden max-w-[56rem] overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-white shadow-[0_24px_60px_-28px_rgba(17,24,39,0.35)] lg:block"
                >
                  <div className="grid grid-cols-3 gap-x-6 px-6 pb-4 pt-5">
                    {EXPLORE_GROUPS.map((group, groupIndex) => (
                      <section key={group.title} aria-labelledby={`${explorePanelId}-g${groupIndex}`}>
                        <h2
                          id={`${explorePanelId}-g${groupIndex}`}
                          className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--subtle-foreground)]"
                        >
                          {group.title}
                        </h2>
                        <ul className="space-y-0.5">
                          {group.items.map((item) => {
                            const Icon = item.icon;
                            const active = isActivePath(currentPath, item.to);
                            return (
                              <li key={item.to}>
                                <Link
                                  to={item.to}
                                  aria-current={active ? "page" : undefined}
                                  onClick={() => setExploreOpen(false)}
                                  className={`group/item flex items-start gap-3 rounded-2xl px-2 py-2 transition-colors ${FOCUS_RING} ${
                                    active ? "bg-[var(--primary-soft)]" : "hover:bg-[var(--surface-subtle)]"
                                  }`}
                                >
                                  <Icon
                                    aria-hidden="true"
                                    className={`mt-0.5 h-4 w-4 shrink-0 ${active ? "text-[var(--primary-text)]" : "text-[var(--subtle-foreground)] group-hover/item:text-[var(--primary-text)]"}`}
                                  />
                                  <span className="min-w-0">
                                    <span className="block text-sm font-semibold leading-tight text-[var(--foreground)]">{item.label}</span>
                                    <span className="mt-0.5 block text-xs leading-snug text-[var(--muted-foreground)]">{item.desc}</span>
                                  </span>
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </section>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] bg-[var(--background)] px-8 py-3 text-sm">
                    <a
                      href={helpUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-2 rounded-full font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] ${FOCUS_RING}`}
                    >
                      <WhatsAppIcon className="h-4 w-4 fill-current text-[#047857]" />
                      Questions? Message the WhatsApp helpline
                    </a>
                    <Link
                      to="/student"
                      onClick={() => setExploreOpen(false)}
                      className={`inline-flex items-center gap-1.5 rounded-full font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] ${FOCUS_RING}`}
                    >
                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                      Student portal
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </nav>

          {/* Desktop actions */}
          <div className="ml-3 hidden shrink-0 items-center gap-1 lg:flex">
            <Link
              to="/login"
              aria-current={currentPath === "/login" ? "page" : undefined}
              className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--foreground)] ${FOCUS_RING}`}
            >
              Sign in
            </Link>
            <Link
              to="/consultation"
              className={`inline-flex items-center whitespace-nowrap rounded-full bg-[var(--primary-text)] px-4 py-2 text-sm font-semibold text-white shadow-xs transition-[filter,transform] duration-150 hover:brightness-[0.92] active:scale-[0.97] motion-reduce:active:scale-100 ${FOCUS_RING}`}
            >
              Talk to an adviser
            </Link>
          </div>

          {/* Mobile actions */}
          <div className="ml-auto flex items-center gap-2 lg:hidden">
            <a
              href={helpUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp the admissions helpline (opens in a new tab)"
              className={`flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-white text-[#047857] transition-colors hover:bg-[var(--surface-subtle)] ${FOCUS_RING}`}
            >
              <WhatsAppIcon className="h-[18px] w-[18px] fill-current" />
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label="Open menu"
              className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-white text-[var(--foreground)] transition-colors hover:bg-[var(--surface-subtle)] ${FOCUS_RING}`}
            >
              <MenuIcon className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

        </div>
      </header>

      <MobileMenuSheet
        open={mobileMenuOpen}
        onClose={closeMobileMenu}
        currentPath={currentPath}
        whatsappUrl={helpUrl}
      />

      <MobileTabBar
        currentPath={currentPath}
        menuOpen={mobileMenuOpen}
        onMoreClick={() => setMobileMenuOpen(true)}
      />
    </>
  );
}

function MobileMenuSheet({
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
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => setMounted(true), []);

  // Scroll lock, focus entry, focus trap and focus restore.
  useEffect(() => {
    if (!open) return;
    const returnFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const raf = requestAnimationFrame(() => closeRef.current?.focus());

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab" || !sheetRef.current) return;
      const focusable = sheetRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      returnFocus?.focus?.();
    };
  }, [open, onClose]);

  if (!mounted) return null;

  const rowClass = (active: boolean) =>
    `flex min-h-[52px] items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors ${FOCUS_RING} ${
      active ? "bg-[var(--primary-soft)]" : "active:bg-[var(--surface-subtle)]"
    }`;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          key="mobile-menu"
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mobile-menu-title"
          className="fixed inset-0 z-[100] flex flex-col justify-end lg:hidden"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#111827]/40 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          <motion.div
            ref={sheetRef}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.32, ease: EASE_EDITORIAL }}
            className="relative flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-[28px] border-t border-[var(--border-subtle)] bg-[var(--background)] text-[var(--foreground)] shadow-[0_-20px_50px_-20px_rgba(17,24,39,0.3)]"
          >
            <div className="shrink-0 px-5 pb-2 pt-2.5">
              <div aria-hidden="true" className="mx-auto mb-2 h-1 w-10 rounded-full bg-[#D1D5DB]" />
              <div className="flex items-center justify-between">
                <h2 id="mobile-menu-title" className="font-display text-lg font-bold tracking-tight">
                  Menu
                </h2>
                <button
                  ref={closeRef}
                  type="button"
                  onClick={onClose}
                  aria-label="Close menu"
                  className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[var(--border-subtle)] bg-white ${FOCUS_RING}`}
                >
                  <CloseIcon className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <nav aria-label="All pages" className="flex-1 overflow-y-auto overscroll-contain px-3 pb-4">
              <ul className="grid grid-cols-2 gap-2 px-2 pb-3 pt-1">
                {PRIMARY_NAV.map((item) => {
                  const active = isActivePath(currentPath, item.to);
                  return (
                    <li key={item.to}>
                      <Link
                        to={item.to}
                        onClick={onClose}
                        aria-current={active ? "page" : undefined}
                        className={`flex min-h-[48px] items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-sm font-semibold transition-colors ${FOCUS_RING} ${
                          active
                            ? "border-[var(--primary)]/40 bg-[var(--primary-soft)] text-[var(--foreground)]"
                            : "border-[var(--border-subtle)] bg-white text-[var(--foreground)]"
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        {item.live && <LiveDot />}
                      </Link>
                    </li>
                  );
                })}
              </ul>

              {EXPLORE_GROUPS.map((group) => (
                <section key={group.title} className="border-t border-[var(--border-subtle)] pt-3 mt-1">
                  <h3 className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--subtle-foreground)]">
                    {group.title}
                  </h3>
                  <ul>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = isActivePath(currentPath, item.to);
                      return (
                        <li key={item.to}>
                          <Link
                            to={item.to}
                            onClick={onClose}
                            aria-current={active ? "page" : undefined}
                            className={rowClass(active)}
                          >
                            <Icon
                              aria-hidden="true"
                              className={`h-[18px] w-[18px] shrink-0 ${active ? "text-[var(--primary-text)]" : "text-[var(--subtle-foreground)]"}`}
                            />
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold leading-tight">{item.label}</span>
                              <span className="block truncate text-xs text-[var(--muted-foreground)]">{item.desc}</span>
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}

              <section className="mt-1 border-t border-[var(--border-subtle)] pt-3">
                <h3 className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--subtle-foreground)]">
                  Account
                </h3>
                <ul>
                  <li>
                    <Link to="/student" onClick={onClose} className={rowClass(isActivePath(currentPath, "/student"))}>
                      <User aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-[var(--subtle-foreground)]" />
                      <span className="text-sm font-semibold">Student portal</span>
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" onClick={onClose} className={rowClass(currentPath === "/login")}>
                      <Lock aria-hidden="true" className="h-[18px] w-[18px] shrink-0 text-[var(--subtle-foreground)]" />
                      <span className="text-sm font-semibold">Sign in</span>
                    </Link>
                  </li>
                </ul>
              </section>
            </nav>

            <div className="shrink-0 space-y-2.5 border-t border-[var(--border-subtle)] bg-white px-5 pb-[calc(0.85rem+env(safe-area-inset-bottom))] pt-3">
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/consultation"
                  onClick={onClose}
                  className={`inline-flex min-h-[48px] items-center justify-center whitespace-nowrap rounded-full bg-[var(--primary-text)] px-3 text-sm font-semibold text-white ${FOCUS_RING}`}
                >
                  Talk to an adviser
                </Link>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={onClose}
                  className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#047857] px-3 text-sm font-semibold text-white ${FOCUS_RING}`}
                >
                  <WhatsAppIcon className="h-4 w-4 fill-current" />
                  WhatsApp
                </a>
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)]">
                <span>Dhaka, Bangladesh</span>
                <span className="flex items-center gap-4">
                  <Link to="/privacy-policy" onClick={onClose} className={`rounded underline underline-offset-2 hover:text-[var(--foreground)] ${FOCUS_RING}`}>
                    Privacy
                  </Link>
                  <Link to="/terms" onClick={onClose} className={`rounded underline underline-offset-2 hover:text-[var(--foreground)] ${FOCUS_RING}`}>
                    Terms
                  </Link>
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function MobileTabBar({
  currentPath,
  menuOpen,
  onMoreClick,
}: {
  currentPath: string;
  menuOpen: boolean;
  onMoreClick: () => void;
}) {
  return (
    <nav
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-subtle)] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = isActivePath(currentPath, tab.to);
          return (
            <li key={tab.to}>
              <Link
                to={tab.to}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 text-[11px] transition-colors ${FOCUS_RING} ${
                  active ? "font-semibold text-[var(--primary-text)]" : "font-medium text-[var(--muted-foreground)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="tab-active-indicator"
                    aria-hidden="true"
                    className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-[var(--primary)]"
                    transition={{ duration: 0.28, ease: EASE_EDITORIAL }}
                  />
                )}
                <span className="relative">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {tab.live && <LiveDot className="absolute -right-1 -top-0.5 ring-2 ring-white" />}
                </span>
                <span className="max-w-full truncate">{tab.label}</span>
                {tab.live && <span className="sr-only">(live data)</span>}
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={onMoreClick}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className={`flex min-h-[58px] w-full cursor-pointer flex-col items-center justify-center gap-1 px-1 text-[11px] font-medium text-[var(--muted-foreground)] ${FOCUS_RING}`}
          >
            <MenuIcon className="h-5 w-5" aria-hidden="true" />
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}
