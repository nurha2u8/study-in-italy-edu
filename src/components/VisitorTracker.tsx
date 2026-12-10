import { useEffect, useRef } from "react";
import { useRouterState } from "@tanstack/react-router";
import { trackPageView } from "@/lib/analytics-store";
import { COOKIE_CONSENT_EVENT, hasAnalyticsConsent } from "@/components/CookieConsent";

export function VisitorTracker() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const lastTrackedPath = useRef<string | null>(null);

  useEffect(() => {
    const sendIfConsented = () => {
      if (!hasAnalyticsConsent()) return;
      if (lastTrackedPath.current === pathname) return;
      lastTrackedPath.current = pathname;
      trackPageView(pathname);
    };

    sendIfConsented();
    window.addEventListener(COOKIE_CONSENT_EVENT, sendIfConsented);
    return () => window.removeEventListener(COOKIE_CONSENT_EVENT, sendIfConsented);
  }, [pathname]);

  return null;
}
