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
      className="fixed bottom-20 left-4 right-4 z-40 mx-auto max-w-xl rounded-2xl border border-[#111827]/15 bg-[#FAF9F6]/95 p-4 shadow-xl backdrop-blur-md md:bottom-5 md:left-5 md:right-auto"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-[#111827]/90">
          We use essential storage for portal sessions and optional privacy-friendly analytics.{" "}
          <Link to="/privacy-policy" className="font-semibold text-[#D96B27] underline">
            Privacy Policy
          </Link>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => choose("essential")}
            className="min-h-[44px] rounded-full border border-[#111827]/20 bg-white px-4 py-2 text-xs font-semibold text-[#111827] hover:bg-[#FAF9F6]"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={() => choose("accepted")}
            className="luxury-primary-cta min-h-[44px] rounded-full px-4 py-2 text-xs font-bold text-white"
          >
            Accept All
          </button>
        </div>
      </div>
    </aside>
  );
}
