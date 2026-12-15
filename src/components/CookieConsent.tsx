import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";

export const COOKIE_CONSENT_KEY = "eb_cookie_consent";
export const COOKIE_CONSENT_EVENT = "eb-cookie-consent-changed";

export function hasAnalyticsConsent(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(COOKIE_CONSENT_KEY) === "accepted";
  } catch {
    return false;
  }
}

export function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(COOKIE_CONSENT_KEY);
      if (!saved) setVisible(true);
    } catch {
      setVisible(false);
    }
  }, []);

  const choose = (value: "accepted" | "essential") => {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, value);
      window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: value }));
    } catch {
      // ignore storage failure
    }
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label="Cookie and analytics consent"
      className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 right-[4.25rem] z-40 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)]/98 p-3.5 shadow-elevated sm:max-w-md lg:bottom-5 lg:left-5 lg:right-auto lg:p-4"
    >
      <div className="flex flex-col gap-2.5">
        <p className="text-xs leading-relaxed text-[var(--foreground)]">
          We use essential storage for portal sessions and optional privacy-friendly analytics.{" "}
          <Link to="/privacy-policy" className="font-semibold text-[var(--primary-hover)] underline underline-offset-2">
            Privacy Policy
          </Link>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => choose("essential")}
            className="min-h-10 rounded-full border border-[var(--border-strong)] bg-white px-3.5 py-1.5 text-xs font-semibold text-[var(--foreground)] transition hover:bg-[var(--surface-subtle)] cursor-pointer"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => choose("accepted")}
            className="luxury-primary-cta min-h-10 rounded-full px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
          >
            Accept All
          </button>
        </div>
      </div>
    </aside>
  );
}
