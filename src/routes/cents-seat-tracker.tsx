import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { universities, bySlug } from "@/data/universities";
import requirementsData from "@/data/requirements.json";
import { EDITORIAL_IMAGES } from "@/data/editorial-assets";
import { MorePlatformTools } from "@/components/MorePlatformTools";
import {
  OFFICIAL_SESSIONS,
  OFFICIAL_CISIA_CALENDAR_URL,
  fetchLiveCentsData,
  refreshLiveCentsData,
  filterOpenSessions,
  isTrulyBookableCasaSession,
  isDateStrictlyAfterRomeToday,
  isRegDeadlineOpenInRome,
  type SessionItem,
} from "@/lib/cents";
import { normalizeSeatAlertPhone, PHONE_FORMAT_HELP_TEXT } from "@/lib/seat-alerts-phone";
import {
  Search,
  ExternalLink,
  RotateCcw,
  MapPin,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  WhatsAppIcon,
  Calendar,
  Clock,
  X,
  BookOpen,
} from "@/components/Icons";

export const Route = createFileRoute("/cents-seat-tracker")({
  head: () => ({
    meta: [
      { title: "CEnT-S @CASA Seat Tracker & Session Directory | Euro-Bangla" },
      {
        name: "description",
        content:
          "Track CISIA CEnT-S @CASA at-home exam sessions, seat availability, registration closing deadlines, and opt-in WhatsApp seat alerts for Italian university admissions.",
      },
      {
        property: "og:title",
        content: "CEnT-S @CASA Seat Tracker & Session Directory | Euro-Bangla",
      },
      {
        property: "og:description",
        content:
          "Inspect CISIA CEnT-S at-home test dates, available seats, registration deadlines, and university entrance-test notes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CentsSeatTracker,
});

interface RequirementEntry {
  slug: string;
  bachelor?: { tests?: string | null };
}

const requirementsBySlug = new Map(
  (requirementsData as RequirementEntry[]).map((r) => [r.slug, r])
);

const VALIDATOR_UNIVERSITIES = [...universities]
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((u) => ({
    name: u.name,
    slug: u.slug,
    testRule:
      requirementsBySlug.get(u.slug)?.bachelor?.tests || "Check official university call",
  }));

const TARGET_FIELDS = [
  { id: "cs-ai", name: "Computer Science, AI & Data Science", group: "STEM", requiredTest: "CEnT-S" },
  { id: "eng-civil", name: "Civil & Environmental Engineering", group: "STEM", requiredTest: "CEnT-S" },
  { id: "eng-mech", name: "Mechanical, Aerospace & Industrial Engineering", group: "STEM", requiredTest: "CEnT-S" },
  { id: "eng-info", name: "Information & Electronic Engineering", group: "STEM", requiredTest: "CEnT-S" },
  { id: "econ-mgmt", name: "Economics, Finance & Management", group: "Economics", requiredTest: "CEnT-S" },
  { id: "biz-admin", name: "Global Governance & Business Administration", group: "Economics", requiredTest: "CEnT-S" },
  { id: "pharmacy", name: "Pharmacy & Life Sciences", group: "Pharmacy", requiredTest: "CEnT-S" },
  { id: "medicine", name: "Medicine & Surgery (Single-Cycle MD)", group: "Medicine", requiredTest: "IMAT" },
] as const;

type SessionDisplayStatus = "available" | "full" | "closed" | "tba";

function deriveSessionStatus(session: SessionItem): SessionDisplayStatus {
  if (isTrulyBookableCasaSession(session)) return "available";
  if (
    session.status === "closed" ||
    !isDateStrictlyAfterRomeToday(session.testDate) ||
    (session.regCloseDate && !isRegDeadlineOpenInRome(session.regCloseDate))
  ) {
    return "closed";
  }
  if (session.status === "unknown" || session.seats === null) return "tba";
  return "full";
}

const SESSION_STATUS_META: Record<
  SessionDisplayStatus,
  { label: string; badgeClass: string }
> = {
  available: {
    label: "Seats Available",
    badgeClass:
      "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  full: {
    label: "Fully Booked",
    badgeClass:
      "bg-amber-50 text-amber-900 border-amber-200",
  },
  closed: {
    label: "Registration Closed",
    badgeClass:
      "bg-[var(--bg-surface-muted)] text-[var(--ink-muted)] border-[var(--border-subtle)]",
  },
  tba: {
    label: "TBA / Unverified",
    badgeClass:
      "bg-[var(--bg-surface-muted)] text-[var(--ink-secondary)] border-[var(--border-subtle)]",
  },
};

function CentsSeatTracker() {
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastSynced, setLastSynced] = useState("Checking…");
  const [liveSource, setLiveSource] = useState<string>("checking");
  const [liveCached, setLiveCached] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [liveFetchedAt, setLiveFetchedAt] = useState<string | null>(null);
  const [autoNotice, setAutoNotice] = useState<string | null>(null);

  const [officialSessions, setOfficialSessions] = useState<SessionItem[]>(OFFICIAL_SESSIONS);
  const seenIdsRef = useRef<Set<string>>(new Set());

  // Session discovery filters
  const [searchQuery, setSearchQuery] = useState("");
  const [universityFilter, setUniversityFilter] = useState("all");
  const [cityFilter, setCityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | SessionDisplayStatus>("all");

  // Academic-information lookup (separate from live session availability)
  const [validatorTargetUni, setValidatorTargetUni] = useState(
    VALIDATOR_UNIVERSITIES[0]?.name ?? ""
  );
  const [validatorTargetField, setValidatorTargetField] = useState<string>(TARGET_FIELDS[0]!.id);

  // Alert form state (never persists phone/email/name to localStorage)
  const [alertName, setAlertName] = useState("");
  const [alertPhone, setAlertPhone] = useState("");
  const [alertEmail, setAlertEmail] = useState("");
  const [alertHoneypot, setAlertHoneypot] = useState("");
  const [alertConsent, setAlertConsent] = useState(false);
  const [alertSubmitted, setAlertSubmitted] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("eb_cents_subscriber");
        return raw ? Boolean(JSON.parse(raw)?.subscribed) : false;
      } catch {
        return false;
      }
    }
    return false;
  });
  const [alertConfirmationMsg, setAlertConfirmationMsg] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("eb_cents_subscriber");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.message === "string") return parsed.message;
        }
      } catch {}
    }
    return "Subscription details are saved. Delivery confirmation is unconfirmed.";
  });
  const [alertDeliveryOk, setAlertDeliveryOk] = useState(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("eb_cents_subscriber");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.whatsappSent === "boolean") return parsed.whatsappSent;
        }
      } catch {}
    }
    return false;
  });
  const [alertDeliveryError, setAlertDeliveryError] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem("eb_cents_subscriber");
        if (raw) {
          const parsed = JSON.parse(raw);
          return typeof parsed.deliveryError === "string" ? parsed.deliveryError : null;
        }
      } catch {}
    }
    return null;
  });
  const [isSubmittingAlert, setIsSubmittingAlert] = useState(false);
  const [isAlertSending, setIsAlertSending] = useState(false);
  const [alertError, setAlertError] = useState<string | null>(null);

  // Preserved 60s background polling + visibility sync via fetchLiveCentsData()
  useEffect(() => {
    let isMounted = true;

    try {
      const saved = localStorage.getItem("eb_cents_seen_sessions");
      if (saved) seenIdsRef.current = new Set(JSON.parse(saved) as string[]);
    } catch {}

    const syncLiveSessions = async () => {
      try {
        const result = await fetchLiveCentsData();
        const sessions = result.sessions;
        if (!isMounted || sessions.length === 0) return;

        const previous = seenIdsRef.current;
        const fresh = previous.size === 0 ? [] : sessions.filter((s) => !previous.has(s.id));
        seenIdsRef.current = new Set(sessions.map((s) => s.id));
        try {
          localStorage.setItem("eb_cents_seen_sessions", JSON.stringify([...seenIdsRef.current]));
        } catch {}

        setOfficialSessions(sessions);
        setLiveSource(result.source);
        setLiveCached(Boolean(result.cached));
        setLiveError(
          result.source === "baseline"
            ? "Official CISIA calendar and mirror could not be reached. Showing static baseline schedule."
            : null
        );
        setLiveFetchedAt(result.fetchedAt);
        setLastSynced(
          result.fetchedAt
            ? new Date(result.fetchedAt).toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
              })
            : "Unavailable"
        );

        if (fresh.length > 0) {
          const openFresh = fresh.filter((s) => isTrulyBookableCasaSession(s));
          if (openFresh.length > 0) {
            setAutoNotice(
              `Newly detected ${openFresh.length} bookable @CASA session${
                openFresh.length > 1 ? "s" : ""
              }: ${openFresh
                .slice(0, 2)
                .map((s) => s.university)
                .join(", ")}${openFresh.length > 2 ? "…" : ""}`
            );
            setTimeout(() => setAutoNotice(null), 15000);
          }
        }
      } catch (err) {
        if (isMounted) {
          setLiveSource((prev) => (prev === "checking" ? "baseline" : prev));
          setLiveError(err instanceof Error ? err.message : "Unable to reach live CEnT-S source.");
        }
      } finally {
        if (isMounted) setIsInitialLoading(false);
      }
    };

    syncLiveSessions();

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && !document.hidden) syncLiveSessions();
    }, 60000);

    const onVisibilityChange = () => {
      if (typeof document !== "undefined" && !document.hidden) syncLiveSessions();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      isMounted = false;
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  async function handleRefresh() {
    setIsRefreshing(true);
    try {
      const result = await refreshLiveCentsData();
      if (result.sessions.length > 0) {
        const previous = seenIdsRef.current;
        const fresh = previous.size === 0 ? [] : result.sessions.filter((s) => !previous.has(s.id));
        seenIdsRef.current = new Set(result.sessions.map((s) => s.id));
        try {
          localStorage.setItem("eb_cents_seen_sessions", JSON.stringify([...seenIdsRef.current]));
        } catch {}
        setOfficialSessions(result.sessions);
        setLiveSource(result.source);
        setLiveCached(Boolean(result.cached));
        setLiveError(
          result.source === "baseline"
            ? "Official CISIA calendar and mirror could not be reached. Showing static baseline schedule."
            : null
        );
        setLiveFetchedAt(result.fetchedAt);
        const openFresh = fresh.filter((s) => isTrulyBookableCasaSession(s));
        if (openFresh.length > 0) {
          setAutoNotice(`Detected ${openFresh.length} newly bookable @CASA session(s).`);
          setTimeout(() => setAutoNotice(null), 15000);
        }
      }
      setLastSynced(
        new Date().toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } catch {
      // Refresh failure leaves existing snapshot untouched.
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleAlertSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (alertHoneypot) return;
    setAlertError(null);

    if (!alertConsent) {
      setAlertError("Please agree to receive WhatsApp seat alerts before subscribing.");
      return;
    }

    const normalized = normalizeSeatAlertPhone(alertPhone);
    if (!normalized.ok) {
      setAlertError(normalized.error);
      return;
    }

    const studentName = alertName.trim() || "Student";
    const phone = normalized.phone;
    const email = alertEmail.trim();
    setAlertPhone(phone);

    setIsSubmittingAlert(true);
    try {
      const res = await fetch("/api/seat-alerts/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: studentName,
          name: studentName,
          phone,
          email,
          consent: alertConsent,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        phone?: string;
        whatsappSent?: boolean;
        whatsapp_sent?: boolean;
        deliveryError?: string;
        delivery_note?: string;
      };

      if (!res.ok || !data.ok) {
        setAlertSubmitted(false);
        try {
          localStorage.removeItem("eb_cents_subscriber");
        } catch {}
        const fallbackErr =
          res.status === 503
            ? "Alert registration could not be saved right now because the database is temporarily unavailable. Please try again later."
            : res.status >= 500
              ? `Helpline server error (${res.status}). Please try again in a moment.`
              : "Failed to register for alerts. Please verify your details and try again.";
        throw new Error(data.error || fallbackErr);
      }

      const savedPhone = data.phone || phone;
      const accepted = data.whatsappSent ?? data.whatsapp_sent ?? false;
      const errReason = !accepted ? data.deliveryError || data.delivery_note || null : null;
      const confirmationMsg = accepted
        ? "Your subscription is saved. WhatsApp accepted the confirmation request; delivery is unconfirmed."
        : "Your subscription is saved. The WhatsApp confirmation request was not accepted; please try again later.";

      setAlertPhone(savedPhone);
      setAlertDeliveryOk(accepted);
      setAlertDeliveryError(errReason);
      setAlertConfirmationMsg(confirmationMsg);

      try {
        localStorage.setItem(
          "eb_cents_subscriber",
          JSON.stringify({
            subscribed: true,
            registeredAt: new Date().toISOString(),
            status: "ACTIVE_ALERTS_ARMED",
            whatsappSent: accepted,
            deliveryError: errReason,
            message: confirmationMsg,
          })
        );
      } catch {}

      setAlertSubmitted(true);
    } catch (err) {
      setAlertError(
        err instanceof Error && err.message === "Failed to fetch"
          ? "Unable to reach the helpline server. Please check your connection and try again."
          : err instanceof Error
            ? err.message
            : "Failed to connect to helpline server. Please try again."
      );
    } finally {
      setIsSubmittingAlert(false);
    }
  }

  async function handleUnsubscribe() {
    setIsAlertSending(true);
    setAlertError(null);
    try {
      const normalized = normalizeSeatAlertPhone(alertPhone);
      const phoneToStop = normalized.ok ? normalized.phone : alertPhone.trim();
      if (!phoneToStop) throw new Error("Enter the registered phone number to turn off alerts.");
      const response = await fetch("/api/seat-alerts/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneToStop, action: "unsubscribe" }),
      });
      const result = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) {
        throw new Error(result.error || "Could not turn off alerts. Please try again.");
      }
      try {
        localStorage.removeItem("eb_cents_subscriber");
      } catch {}
      setAlertConfirmationMsg("Seat alerts have been turned off.");
      setAlertDeliveryOk(false);
      setAlertDeliveryError(null);
      setAlertConsent(false);
      setAlertSubmitted(false);
      setAutoNotice("Seat alerts have been turned off for this number.");
    } catch (error) {
      setAlertError(
        error instanceof Error ? error.message : "Could not turn off alerts. Please try again."
      );
    } finally {
      setIsAlertSending(false);
    }
  }

  // Derived real-data metrics
  const availableSessions = useMemo(
    () => filterOpenSessions(officialSessions),
    [officialSessions]
  );

  const totalOpenSeats = useMemo(
    () =>
      availableSessions.reduce(
        (sum, s) => sum + (typeof s.seats === "number" && s.seats > 0 ? s.seats : 0),
        0
      ),
    [availableSessions]
  );

  const distinctUniversities = useMemo(
    () => Array.from(new Set(officialSessions.map((s) => s.university))).sort((a, b) => a.localeCompare(b)),
    [officialSessions]
  );

  const distinctCities = useMemo(
    () => Array.from(new Set(officialSessions.map((s) => s.city))).sort((a, b) => a.localeCompare(b)),
    [officialSessions]
  );

  const enrichedSessions = useMemo(
    () =>
      officialSessions.map((session) => ({
        session,
        displayStatus: deriveSessionStatus(session),
        bookable: isTrulyBookableCasaSession(session),
      })),
    [officialSessions]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<SessionDisplayStatus, number> = {
      available: 0,
      full: 0,
      closed: 0,
      tba: 0,
    };
    for (const item of enrichedSessions) {
      counts[item.displayStatus] += 1;
    }
    return counts;
  }, [enrichedSessions]);

  const filteredSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedSessions.filter(({ session, displayStatus }) => {
      if (universityFilter !== "all" && session.university !== universityFilter) return false;
      if (cityFilter !== "all" && session.city !== cityFilter) return false;
      if (statusFilter !== "all" && displayStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        session.university.toLowerCase().includes(q) ||
        session.city.toLowerCase().includes(q) ||
        session.testDate.toLowerCase().includes(q)
      );
    });
  }, [enrichedSessions, universityFilter, cityFilter, statusFilter, searchQuery]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    universityFilter !== "all" ||
    cityFilter !== "all" ||
    statusFilter !== "all";

  const resetFilters = () => {
    setSearchQuery("");
    setUniversityFilter("all");
    setCityFilter("all");
    setStatusFilter("all");
  };

  const currentSelectedField = useMemo(
    () => TARGET_FIELDS.find((f) => f.id === validatorTargetField) ?? TARGET_FIELDS[0]!,
    [validatorTargetField]
  );

  const currentSelectedUni = useMemo(
    () =>
      VALIDATOR_UNIVERSITIES.find((u) => u.name === validatorTargetUni) ??
      VALIDATOR_UNIVERSITIES[0]!,
    [validatorTargetUni]
  );

  const sourceLabel =
    liveSource === "cisia"
      ? liveCached
        ? "Official CISIA Calendar (Cached Snapshot)"
        : "Official CISIA Calendar"
      : liveSource === "shariar"
        ? "Secondary Mirror Source"
        : liveSource === "checking"
          ? "Checking Official CISIA Source…"
          : "Offline Baseline Schedule";

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {autoNotice && (
        <div
          role="status"
          className="fixed bottom-20 right-4 z-50 max-w-sm rounded-xl border border-[var(--border-subtle)] bg-[var(--ink-primary)] px-4 py-3 text-xs font-medium text-[var(--bg-canvas)] shadow-lg lg:bottom-6"
        >
          {autoNotice}
        </div>
      )}

      {/* A. Editorial Hero */}
      <section className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-medium uppercase tracking-wider text-[var(--ink-secondary)]">
                <Calendar className="h-3.5 w-3.5 text-[var(--primary)]" />
                CISIA @CASA Seat Tracker · Italy
              </div>

              <h1 className="mt-5 font-serif text-4xl font-semibold tracking-tight text-[var(--ink-primary)] sm:text-5xl">
                Find Your CEnT-S @CASA Exam Session
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
                Explore supported remote (<em>@CASA</em>) CEnT-S sessions, check verified seat
                counts and registration closing times (2:00 PM CET/CEST), and subscribe to
                opt-in WhatsApp seat alerts.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#sessions"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-95"
                >
                  Explore Sessions
                  <ArrowRight className="h-4 w-4" />
                </a>
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition hover:bg-[var(--bg-surface-muted)] disabled:opacity-60"
                >
                  <RotateCcw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                  {isRefreshing ? "Refreshing…" : "Refresh Source"}
                </button>
                <a
                  href={OFFICIAL_CISIA_CALENDAR_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-1.5 px-2 text-sm font-medium text-[var(--primary)] hover:underline"
                >
                  Official CISIA Calendar
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-sm">
                <img
                  src={EDITORIAL_IMAGES.centsExam.src}
                  srcSet={EDITORIAL_IMAGES.centsExam.srcSet}
                  sizes="(min-width: 1024px) 40vw, 100vw"
                  width={EDITORIAL_IMAGES.centsExam.width}
                  height={EDITORIAL_IMAGES.centsExam.height}
                  alt={EDITORIAL_IMAGES.centsExam.alt}
                  loading="eager"
                  decoding="async"
                  className="aspect-[16/10] w-full object-cover"
                />
                <div className="border-t border-[var(--border-subtle)] px-4 py-3 text-xs text-[var(--ink-muted)]">
                  Statutory CISIA fee: <strong className="text-[var(--ink-primary)]">€55.00</strong>.
                  Confirm your target programme&apos;s official call (<em>Bando</em>) before booking.
                </div>
              </div>
            </div>
          </div>

          {/* B. Live Seat Overview & C. Data Source Freshness */}
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="font-serif text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                {officialSessions.length}
              </div>
              <div className="mt-0.5 text-xs text-[var(--ink-muted)]">Supported @CASA Sessions</div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="font-serif text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                {availableSessions.length}
              </div>
              <div className="mt-0.5 text-xs text-[var(--ink-muted)]">Bookable Sessions</div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="font-serif text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                {totalOpenSeats}
              </div>
              <div className="mt-0.5 text-xs text-[var(--ink-muted)]">Available Seats</div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="font-serif text-2xl font-semibold tabular-nums text-[var(--ink-primary)]">
                {distinctUniversities.length}
              </div>
              <div className="mt-0.5 text-xs text-[var(--ink-muted)]">Session Universities</div>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
              <div className="text-[var(--ink-secondary)]">
                <span className="font-semibold text-[var(--ink-primary)]">Data Source:</span>{" "}
                {sourceLabel}
                {liveError ? ` — ${liveError}` : "."}
              </div>
            </div>
            <div
              className="shrink-0 text-[var(--ink-muted)] tabular-nums"
              title={liveFetchedAt ? `Fetched at ${liveFetchedAt}` : undefined}
            >
              Last checked: <strong className="text-[var(--ink-primary)]">{lastSynced}</strong>
            </div>
          </div>
        </div>
      </section>

      {/* D–G. Session Discovery, Filters & Cards */}
      <section id="sessions" className="border-b border-[var(--border-subtle)] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
                @CASA At-Home Exam Sessions
              </h2>
              <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                Showing{" "}
                <strong className="text-[var(--ink-primary)]">{filteredSessions.length}</strong> of{" "}
                <strong className="text-[var(--ink-primary)]">{officialSessions.length}</strong>{" "}
                sessions ({isInitialLoading ? "checking source…" : sourceLabel}).
              </p>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[40px] items-center gap-1.5 self-start rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-surface-muted)] sm:self-auto"
              >
                <X className="h-3.5 w-3.5" />
                Reset filters
              </button>
            )}
          </div>

          <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <div className="grid gap-3 md:grid-cols-12">
              <div className="relative md:col-span-5">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search university, city, or exam date..."
                  aria-label="Search CEnT-S @CASA sessions"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2.5 pl-10 pr-3.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>

              <div className="md:col-span-4">
                <select
                  value={universityFilter}
                  onChange={(e) => setUniversityFilter(e.target.value)}
                  aria-label="Filter by session university"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-[var(--primary)] focus:outline-none"
                >
                  <option value="all">All Session Universities ({distinctUniversities.length})</option>
                  {distinctUniversities.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  aria-label="Filter by session city"
                  className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] focus:border-[var(--primary)] focus:outline-none"
                >
                  <option value="all">All Cities ({distinctCities.length})</option>
                  {distinctCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
              <span className="mr-1 text-xs font-medium text-[var(--ink-muted)]">Status:</span>
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium transition ${
                  statusFilter === "all"
                    ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                All ({officialSessions.length})
              </button>
              {(["available", "full", "closed", "tba"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium transition ${
                    statusFilter === st
                      ? "border-[var(--ink-primary)] bg-[var(--ink-primary)] text-[var(--bg-canvas)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {SESSION_STATUS_META[st].label} ({statusCounts[st]})
                </button>
              ))}
            </div>
          </div>

          {filteredSessions.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
              <p className="font-serif text-xl font-medium text-[var(--ink-primary)]">
                No CEnT-S @CASA sessions match your filters
              </p>
              <p className="mt-2 text-sm text-[var(--ink-secondary)]">
                Try resetting filters or check the official CISIA calendar directly for newly
                published rounds.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--primary)] px-4 py-2.5 text-sm font-medium text-white"
              >
                Reset all filters
              </button>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {filteredSessions.map(({ session, displayStatus, bookable }) => {
                const uniMatch = bySlug(session.slug);
                const meta = SESSION_STATUS_META[displayStatus];
                return (
                  <article
                    key={session.id}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
                  >
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-medium uppercase tracking-wider text-[var(--primary)]">
                            CEnT-S @CASA · {session.testDate}
                          </div>
                          <h3 className="mt-1 font-serif text-xl font-semibold text-[var(--ink-primary)]">
                            {uniMatch ? (
                              <Link
                                to="/universities/$slug"
                                params={{ slug: uniMatch.slug }}
                                className="hover:text-[var(--primary)] hover:underline"
                              >
                                {session.university}
                              </Link>
                            ) : (
                              session.university
                            )}
                          </h3>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${meta.badgeClass}`}
                        >
                          <Clock className="h-3 w-3" />
                          {meta.label}
                        </span>
                      </div>

                      <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs">
                        <div>
                          <div className="text-[var(--ink-muted)]">Location</div>
                          <div className="mt-0.5 flex items-center gap-1 font-medium text-[var(--ink-primary)]">
                            <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" />
                            {session.city}
                          </div>
                        </div>
                        <div>
                          <div className="text-[var(--ink-muted)]">Available Seats</div>
                          <div className="mt-0.5 font-semibold tabular-nums text-[var(--ink-primary)]">
                            {typeof session.seats === "number" ? session.seats : "TBA"}
                          </div>
                        </div>
                        <div className="col-span-2 border-t border-[var(--border-subtle)] pt-2">
                          <span className="text-[var(--ink-muted)]">Registration closes: </span>
                          <span className="font-medium text-[var(--ink-primary)]">
                            {session.regCloseDate || "Check CISIA"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3.5">
                      <span className="text-xs text-[var(--ink-muted)]">
                        Mode: Remote (@CASA)
                      </span>
                      {bookable ? (
                        <a
                          href={session.bookingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-medium text-white hover:opacity-95"
                        >
                          Book on CISIA
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : (
                        <a
                          href={session.bookingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--primary)] hover:underline"
                        >
                          View on CISIA
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* I. WhatsApp Alert Registration Experience */}
      <section id="alerts" className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)]">
                <WhatsAppIcon className="h-3.5 w-3.5 text-[var(--primary)]" />
                Opt-In WhatsApp Seat Alerts
              </div>
              <h2 className="mt-4 font-serif text-2xl font-semibold text-[var(--ink-primary)] sm:text-3xl">
                Get Notified When @CASA Seats Open
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
                When an active scheduled check detects a newly bookable CISIA <em>@CASA</em>{" "}
                session, subscribed numbers receive a template alert. Explicit consent is required,
                and you can turn off alerts at any time.
              </p>

              {/* Critical Production Cron Limitation Notice */}
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900">
                <strong>Important Monitoring Notice:</strong> Automated background cron monitoring
                in production is currently unconfirmed due to Cloudflare account cron quota limits.
                Saving a subscription does not guarantee continuous background checks or handset
                delivery—please continue checking the{" "}
                <a
                  href={OFFICIAL_CISIA_CALENDAR_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  official CISIA calendar
                </a>{" "}
                directly.
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6">
                {alertSubmitted ? (
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary)]" />
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
                          Subscription Active
                        </h3>
                        <p className="mt-1 text-sm text-[var(--ink-secondary)]">
                          {alertConfirmationMsg}
                        </p>
                        {!alertDeliveryOk && alertDeliveryError && (
                          <p className="mt-1 text-xs text-[var(--ink-muted)]">
                            Provider note: {alertDeliveryError}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-[var(--border-subtle)] pt-4 space-y-3">
                      <label htmlFor="unsubscribe-phone" className="block text-xs font-medium text-[var(--ink-secondary)]">
                        Confirm number to turn off alerts
                      </label>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <input
                          id="unsubscribe-phone"
                          type="tel"
                          value={alertPhone}
                          onChange={(e) => setAlertPhone(e.target.value)}
                          placeholder="e.g. 017XXXXXXXX or +88017XXXXXXXX"
                          className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
                        />
                        <button
                          type="button"
                          onClick={handleUnsubscribe}
                          disabled={isAlertSending}
                          className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-60"
                        >
                          {isAlertSending ? "Updating…" : "Turn Off Alerts"}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleAlertSubmit} className="space-y-4" noValidate>
                    <input
                      type="text"
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={alertHoneypot}
                      onChange={(e) => setAlertHoneypot(e.target.value)}
                      className="hidden"
                      aria-hidden="true"
                    />

                    <div>
                      <label htmlFor="alert-name" className="block text-xs font-medium text-[var(--ink-primary)]">
                        Full Name
                      </label>
                      <input
                        id="alert-name"
                        type="text"
                        value={alertName}
                        onChange={(e) => setAlertName(e.target.value)}
                        placeholder="e.g. Tanvir Ahmed"
                        className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--primary)] focus:outline-none"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="alert-phone" className="block text-xs font-medium text-[var(--ink-primary)]">
                          WhatsApp Number *
                        </label>
                        <input
                          id="alert-phone"
                          type="tel"
                          required
                          value={alertPhone}
                          onChange={(e) => setAlertPhone(e.target.value)}
                          placeholder="017XXXXXXXX or +88017XXXXXXXX"
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--primary)] focus:outline-none"
                        />
                        <p className="mt-1 text-[11px] text-[var(--ink-muted)]">
                          {PHONE_FORMAT_HELP_TEXT}
                        </p>
                      </div>

                      <div>
                        <label htmlFor="alert-email" className="block text-xs font-medium text-[var(--ink-primary)]">
                          Email (Optional)
                        </label>
                        <input
                          id="alert-email"
                          type="email"
                          value={alertEmail}
                          onChange={(e) => setAlertEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--primary)] focus:outline-none"
                        />
                      </div>
                    </div>

                    <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      <input
                        type="checkbox"
                        checked={alertConsent}
                        onChange={(e) => setAlertConsent(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-[var(--border-subtle)]"
                      />
                      <span>
                        I agree to receive opt-in WhatsApp CEnT-S seat alerts from Euro-Bangla
                        Student Helpline. I understand API acceptance does not guarantee handset
                        delivery.
                      </span>
                    </label>

                    {alertError && (
                      <div
                        role="alert"
                        className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800"
                      >
                        {alertError}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmittingAlert}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-95 disabled:opacity-60"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      {isSubmittingAlert ? "Saving Subscription…" : "Turn on Free Seat Alerts"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* F (Lookup) & H. CEnT-S Information and Academic Lookup */}
      <section className="border-b border-[var(--border-subtle)] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--primary)]">
              <ShieldCheck className="h-4 w-4" />
              Academic Information Lookup · {VALIDATOR_UNIVERSITIES.length} Directory Universities
            </div>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-[var(--ink-primary)]">
              University Entrance Exam Lookup
            </h2>
            <p className="mt-1.5 max-w-3xl text-sm text-[var(--ink-secondary)]">
              Inspect recorded Bachelor&apos;s entrance-test notes across our{" "}
              {VALIDATOR_UNIVERSITIES.length}-university directory. Listing a university here is
              for academic reference only—it does not confirm CEnT-S acceptance for your specific
              programme or live <em>@CASA</em> seat availability.
            </p>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <label htmlFor="validator-uni" className="block text-xs font-medium text-[var(--ink-primary)]">
                    Target Italian Public University
                  </label>
                  <select
                    id="validator-uni"
                    value={validatorTargetUni}
                    onChange={(e) => setValidatorTargetUni(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)]"
                  >
                    {VALIDATOR_UNIVERSITIES.map((u) => (
                      <option key={u.slug} value={u.name}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="validator-field" className="block text-xs font-medium text-[var(--ink-primary)]">
                    Academic Field
                  </label>
                  <select
                    id="validator-field"
                    value={validatorTargetField}
                    onChange={(e) => setValidatorTargetField(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)]"
                  >
                    {TARGET_FIELDS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.requiredTest})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 space-y-3">
                {currentSelectedField.group === "Medicine" ? (
                  <>
                    <div className="text-xs font-semibold uppercase tracking-wider text-rose-700">
                      IMAT Required (CEnT-S Not Applicable)
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
                      Medicine &amp; Surgery Uses Nationwide IMAT
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                      English-taught single-cycle Medicine &amp; Surgery programmes use the national
                      IMAT exam rather than CEnT-S.
                    </p>
                  </>
                ) : (
                  <>
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
                      Programme Verification Required
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
                      {currentSelectedUni.name}
                    </h3>
                    <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                      Recorded Bachelor&apos;s test note:{" "}
                      <strong className="text-[var(--ink-primary)]">
                        {currentSelectedUni.testRule}
                      </strong>
                    </p>
                    <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
                      Always confirm whether your target degree accepts CEnT-S, TOLC, or a local
                      exam in the official <em>Bando</em> before paying the €55 CISIA fee.
                    </p>
                  </>
                )}
                <Link
                  to="/universities/$slug"
                  params={{ slug: currentSelectedUni.slug }}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:underline"
                >
                  Open {currentSelectedUni.name} Dossier
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <BookOpen className="h-5 w-5 text-[var(--primary)]" />
              <h3 className="mt-3 font-serif text-lg font-semibold text-[var(--ink-primary)]">
                What is CEnT-S?
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                Administered by CISIA in English, CEnT-S is used by participating Italian public
                universities for selected English-taught degree admissions.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <ShieldCheck className="h-5 w-5 text-[var(--primary)]" />
              <h3 className="mt-3 font-serif text-lg font-semibold text-[var(--ink-primary)]">
                Remote @CASA Setup
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                @CASA sessions require a laptop running Safe Exam Browser (SEB) with webcam plus a
                smartphone on Zoom providing a 360° room view to the proctor.
              </p>
            </div>

            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              <AlertCircle className="h-5 w-5 text-[var(--primary)]" />
              <h3 className="mt-3 font-serif text-lg font-semibold text-[var(--ink-primary)]">
                Verify Before Booking
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                A CEnT-S score alone does not guarantee admission—each university sets its own
                minimum score, ranking rules, and deadline in its official call.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* J. Final Help & Consultation */}
      <section className="bg-[var(--bg-surface)] py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="flex flex-col gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[var(--ink-primary)]">
                Need Help Planning Your Exam &amp; Admission Timeline?
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[var(--ink-secondary)]">
                Compare university deadlines, check Bachelor&apos;s test requirements, or book a
                consultation with Euro-Bangla Student Helpline.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/consultation"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-white hover:opacity-95"
              >
                Book Consultation
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/deadlines"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-surface-muted)]"
              >
                Admission Deadlines
              </Link>
            </div>
          </div>

          <MorePlatformTools currentPath="/cents-seat-tracker" />
        </div>
      </section>
    </div>
  );
}
