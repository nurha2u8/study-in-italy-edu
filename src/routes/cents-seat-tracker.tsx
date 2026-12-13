import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { universities, bySlug } from "@/data/universities";
import requirementsData from "@/data/requirements.json";
import { MorePlatformTools } from "@/components/MorePlatformTools";
import { PageVideoHero } from "@/components/PageVideoHero";
import { EmptyState, PageContainer, PageSection, StatusBadge, type StatusTone } from "@/components/ui/primitives";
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

const SESSION_STATUS_META: Record<SessionDisplayStatus, { label: string; tone: StatusTone }> = {
  available: { label: "Seats Available", tone: "open" },
  full: { label: "Fully Booked", tone: "opening_soon" },
  closed: { label: "Registration Closed", tone: "closed" },
  tba: { label: "TBA / Unverified", tone: "tba" },
};

/* ------------------------------------------------------------------ */
/* Shared styles and small building blocks                              */
/* ------------------------------------------------------------------ */

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]";

/** 16px on phones (no iOS zoom), 48px tall. */
const fieldClass = `min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] sm:text-sm ${focusRing}`;

const primaryButton = `inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--primary)] px-5 text-sm font-bold text-white transition-colors hover:bg-[var(--primary-hover)] disabled:opacity-60 ${focusRing}`;

const secondaryButton = `inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] px-4 text-sm font-semibold text-[var(--foreground)] transition-colors hover:border-[var(--primary-text)] disabled:opacity-60 ${focusRing}`;

const textLink = `inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-[var(--primary-text)] underline-offset-4 hover:underline ${focusRing}`;

function Chapter({
  id,
  index,
  kicker,
  title,
  description,
}: {
  id: string;
  index: string;
  kicker: string;
  title: string;
  description?: ReactNode;
}) {
  return (
    <div className="grid gap-4 lg:grid-cols-12 lg:items-end">
      <div className="lg:col-span-7">
        <p className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--primary-text)]">
          <span className="tabular-nums">{index}</span>
          <span aria-hidden="true" className="h-px w-6 bg-[var(--primary)]" />
          <span>{kicker}</span>
        </p>
        <h2
          id={id}
          className="mt-3 font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--foreground)] text-balance sm:text-4xl"
        >
          {title}
        </h2>
      </div>
      {description && (
        <div className="lg:col-span-5 lg:pb-1">
          <p className="text-sm leading-relaxed text-[var(--muted-foreground)] sm:text-base">{description}</p>
        </div>
      )}
    </div>
  );
}

type Tone = "ok" | "warn" | "neutral";

const DOT: Record<Tone, string> = {
  ok: "bg-[var(--status-open)]",
  warn: "bg-[var(--status-soon)]",
  neutral: "bg-[var(--status-closed)]",
};

function StatusCard({
  kicker,
  tone,
  title,
  children,
  actions,
  testId,
}: {
  kicker: string;
  tone: Tone;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
  testId: string;
}) {
  return (
    <section
      aria-label={kicker}
      data-testid={testId}
      className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 sm:p-5"
    >
      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
        <span aria-hidden="true" className={`h-2 w-2 rounded-full ${DOT[tone]}`} />
        {kicker}
      </p>
      <p className="mt-2 font-display text-lg font-extrabold leading-snug text-[var(--foreground)]">{title}</p>
      <div className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">{children}</div>
      {actions && <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">{actions}</div>}
    </section>
  );
}

function formatFetchedAt(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return null;
  return d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

function CentsSeatTracker() {
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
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

  // ---- Display-only derivations (no change to data or alert behaviour) ----
  const fetchedLabel = formatFetchedAt(liveFetchedAt);
  const seatData: { tone: Tone; title: string; detail: string } =
    liveSource === "checking"
      ? { tone: "neutral", title: "Checking the CISIA calendar…", detail: "Showing our saved schedule until the first check finishes." }
      : liveSource === "cisia"
        ? liveCached
          ? { tone: "warn", title: "Saved copy of the CISIA calendar", detail: "The latest check could not reach CISIA, so this is the last copy we fetched." }
          : { tone: "ok", title: "Official CISIA calendar", detail: "Sessions and seat counts as published by CISIA." }
        : liveSource === "shariar"
          ? { tone: "warn", title: "Secondary mirror source", detail: "CISIA could not be reached; this comes from a third-party mirror. Confirm on CISIA." }
          : { tone: "warn", title: "Saved baseline schedule", detail: "CISIA and the mirror could not be reached. Seat counts may be out of date." };

  const alertsTone: Tone = alertSubmitted ? "ok" : "neutral";

  return (
    <div className="pb-8">
      {autoNotice && (
        <div
          role="status"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 right-[4.25rem] z-40 rounded-2xl bg-[var(--foreground)] px-4 py-3 text-sm font-medium text-[var(--background)] shadow-soft lg:bottom-6 lg:left-6 lg:right-auto lg:max-w-sm"
        >
          {autoNotice}
        </div>
      )}

      <PageVideoHero routePath="/cents-seat-tracker" headingAs="h1" compact>
        <div className="grid gap-3 sm:grid-cols-2">
          <StatusCard
            testId="seat-data-status"
            kicker="Seat data"
            tone={seatData.tone}
            title={seatData.title}
            actions={
              <>
                <button type="button" onClick={handleRefresh} disabled={isRefreshing} className={`${textLink} disabled:opacity-60`}>
                  <RotateCcw aria-hidden="true" className={`h-4 w-4 ${isRefreshing ? "motion-safe:animate-spin" : ""}`} />
                  {isRefreshing ? "Checking…" : "Check again"}
                </button>
                <a href={OFFICIAL_CISIA_CALENDAR_URL} target="_blank" rel="noopener noreferrer" className={textLink}>
                  CISIA calendar <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </>
            }
          >
            <p>{seatData.detail}</p>
            <p className="mt-1">
              <span className="font-semibold text-[var(--foreground)]">Fetched: </span>
              <span className="tabular-nums" title={liveFetchedAt ?? undefined} data-testid="fetched-at">
                {fetchedLabel ?? (isInitialLoading ? "checking…" : "not available")}
              </span>
            </p>
            <p className="mt-1 text-xs">
              Our server re-reads CISIA at most every 2 minutes; this page asks it again every minute while open.
            </p>
          </StatusCard>

          <StatusCard
            testId="alert-status"
            kicker="WhatsApp alerts"
            tone={alertsTone}
            title={alertSubmitted ? "Alerts on for this device" : "Not set up on this device"}
            actions={
              <a href="#alerts" className={textLink}>
                {alertSubmitted ? "Manage alerts" : "Set up alerts"} <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </a>
            }
          >
            <p>
              A separate service from the seat data above: alerts are sent only when a scheduled background
              check finds a newly bookable session. That background checking is not yet confirmed in production,
              so keep checking the calendar yourself.
            </p>
          </StatusCard>
        </div>
      </PageVideoHero>

      {/* 01 — Sessions */}
      <PageSection surface="canvas" aria-labelledby="sessions-title">
        <PageContainer>
          <div id="sessions" className="scroll-mt-24">
            <Chapter
              id="sessions-title"
              index="01"
              kicker="@CASA at-home sessions"
              title="Find a session with seats."
              description={
                <>
                  Remote CEnT-S sessions you can take from home. Registration closes at 2:00 PM CET/CEST on the
                  date shown; booking and the €55 CISIA fee are on CISIA.
                </>
              }
            />
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-y-4 border-y border-[var(--border-subtle)] py-5 sm:grid-cols-4 sm:divide-x sm:divide-[var(--border-subtle)]">
            {[
              { value: officialSessions.length, label: "@CASA sessions listed" },
              { value: availableSessions.length, label: "Bookable now" },
              { value: totalOpenSeats, label: "Seats shown as free" },
              { value: distinctUniversities.length, label: "Host universities" },
            ].map((item, index) => (
              <div
                key={item.label}
                className={`flex min-w-0 flex-col-reverse justify-end ${index > 0 ? "sm:pl-5" : ""} ${index % 2 === 1 ? "pl-4 sm:pl-5" : ""}`}
              >
                <dt className="mt-1.5 text-xs font-semibold text-[var(--muted-foreground)]">{item.label}</dt>
                <dd className="font-display text-2xl font-extrabold tabular-nums leading-none text-[var(--foreground)] sm:text-[1.75rem]">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          {liveError && (
            <div role="status" className="mt-5 flex gap-3 rounded-2xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4 text-sm text-[var(--foreground)]">
              <AlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-warning-fg)]" />
              <p>
                {liveError} Check the{" "}
                <a href={OFFICIAL_CISIA_CALENDAR_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                  official CISIA calendar
                </a>{" "}
                before booking.
              </p>
            </div>
          )}

          <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-4 sm:p-5">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
              <div className="sm:col-span-2 lg:col-span-6">
                <label htmlFor="session-search" className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]">
                  University, city or date
                </label>
                <div className="relative">
                  <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
                  <input
                    id="session-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="e.g. Padova, Milan, 12 Mar"
                    className={`${fieldClass} pl-10`}
                  />
                </div>
              </div>
              <div className="lg:col-span-3">
                <label htmlFor="session-university" className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]">
                  Host university
                </label>
                <select id="session-university" value={universityFilter} onChange={(e) => setUniversityFilter(e.target.value)} className={fieldClass}>
                  <option value="all">All ({distinctUniversities.length})</option>
                  {distinctUniversities.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-3">
                <label htmlFor="session-city" className="mb-1.5 block text-xs font-semibold text-[var(--foreground)]">
                  City
                </label>
                <select id="session-city" value={cityFilter} onChange={(e) => setCityFilter(e.target.value)} className={fieldClass}>
                  <option value="all">All ({distinctCities.length})</option>
                  {distinctCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div role="group" aria-label="Session status" className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-4">
              {(["all", "available", "full", "closed", "tba"] as const).map((st) => {
                const active = statusFilter === st;
                const count = st === "all" ? officialSessions.length : statusCounts[st];
                return (
                  <button
                    key={st}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStatusFilter(st)}
                    className={`inline-flex min-h-10 items-center rounded-full border px-3.5 text-xs font-semibold transition-colors ${focusRing} ${
                      active
                        ? "border-[var(--foreground)] bg-[var(--foreground)] text-[var(--background)]"
                        : "border-[var(--border-strong)] bg-[var(--surface)] text-[var(--foreground)] hover:border-[var(--primary-text)]"
                    }`}
                  >
                    {st === "all" ? "All" : SESSION_STATUS_META[st].label}
                    <span className="ml-1.5 tabular-nums opacity-75">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--muted-foreground)]" aria-live="polite">
              {isInitialLoading ? (
                "Checking the CISIA calendar…"
              ) : (
                <>
                  Showing <strong className="font-semibold text-[var(--foreground)]">{filteredSessions.length}</strong> of{" "}
                  {officialSessions.length} sessions
                </>
              )}
            </p>
            {hasActiveFilters && (
              <button type="button" onClick={resetFilters} className={textLink}>
                <RotateCcw aria-hidden="true" className="h-4 w-4" />
                Reset filters
              </button>
            )}
          </div>

          {filteredSessions.length === 0 ? (
            <EmptyState
              className="mt-4"
              title="No @CASA sessions match"
              description="Clear the filters, or check the official CISIA calendar for newly published rounds."
              action={
                <button type="button" onClick={resetFilters} className={primaryButton}>
                  Reset all filters
                </button>
              }
            />
          ) : (
            <ul className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredSessions.map(({ session, displayStatus, bookable }) => {
                const uniMatch = bySlug(session.slug);
                const meta = SESSION_STATUS_META[displayStatus];
                return (
                  <li key={session.id}>
                    <article className="flex h-full flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5">
                      <div className="flex items-start justify-between gap-3">
                        <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-[var(--primary-text)]">
                          <Calendar aria-hidden="true" className="h-3.5 w-3.5" />
                          {session.testDate}
                        </p>
                        <StatusBadge tone={meta.tone} className="shrink-0">
                          {meta.label}
                        </StatusBadge>
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[var(--foreground)]">
                        {uniMatch ? (
                          <Link
                            to="/universities/$slug"
                            params={{ slug: uniMatch.slug }}
                            className={`underline-offset-4 hover:text-[var(--primary-text)] hover:underline ${focusRing}`}
                          >
                            {session.university}
                          </Link>
                        ) : (
                          session.university
                        )}
                      </h3>
                      <div className="mt-4 flex items-end justify-between gap-3">
                        <div>
                          <p className="font-display text-3xl font-extrabold tabular-nums leading-none text-[var(--foreground)]">
                            {typeof session.seats === "number" ? session.seats : "TBA"}
                          </p>
                          <p className="mt-1 text-xs text-[var(--muted-foreground)]">seats shown</p>
                        </div>
                        <p className="flex items-center gap-1 text-sm text-[var(--muted-foreground)]">
                          <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                          {session.city}
                        </p>
                      </div>
                      <p className="mt-4 border-t border-[var(--border-subtle)] pt-3 text-sm text-[var(--muted-foreground)]">
                        Registration closes:{" "}
                        <span className="font-semibold text-[var(--foreground)]">{session.regCloseDate || "Check CISIA"}</span>
                      </p>
                      <div className="mt-auto pt-4">
                        {bookable ? (
                          <a href={session.bookingUrl} target="_blank" rel="noopener noreferrer" className={`${primaryButton} w-full`}>
                            Book on CISIA <ExternalLink aria-hidden="true" className="h-4 w-4" />
                            <span className="sr-only">(opens in a new tab)</span>
                          </a>
                        ) : (
                          <a href={session.bookingUrl} target="_blank" rel="noopener noreferrer" className={textLink}>
                            View on CISIA <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                            <span className="sr-only">(opens in a new tab)</span>
                          </a>
                        )}
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </PageContainer>
      </PageSection>

      {/* 02 — Alerts */}
      <PageSection surface="white" bordered aria-labelledby="alerts-title">
        <PageContainer>
          <div id="alerts" className="scroll-mt-24 grid gap-8 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5">
              <p className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.14em] text-[var(--primary-text)]">
                <span className="tabular-nums">02</span>
                <span aria-hidden="true" className="h-px w-6 bg-[var(--primary)]" />
                <span>WhatsApp seat alerts</span>
              </p>
              <h2 id="alerts-title" className="mt-3 font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.025em] text-[var(--foreground)] sm:text-4xl">
                Get a message when seats open.
              </h2>
              <ol className="mt-6 space-y-4">
                {[
                  { t: "You opt in", d: "Your number is saved only after you tick the consent box." },
                  { t: "A scheduled check finds new seats", d: "When an active background check detects a newly bookable @CASA session, subscribed numbers receive a template alert." },
                  { t: "You book on CISIA", d: "The alert points you to CISIA; it does not reserve a seat." },
                ].map((s, i) => (
                  <li key={s.t} className="grid grid-cols-[2rem_1fr] gap-x-3">
                    <span className="font-display text-lg font-extrabold tabular-nums text-[var(--primary-text)]">{i + 1}</span>
                    <div>
                      <p className="text-sm font-bold text-[var(--foreground)]">{s.t}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-[var(--muted-foreground)]">{s.d}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-6 flex gap-3 rounded-2xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4 text-sm leading-relaxed text-[var(--foreground)]">
                <AlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-warning-fg)]" />
                <p>
                  <strong>Monitoring notice:</strong> automated background cron monitoring in production is currently
                  unconfirmed due to Cloudflare account cron quota limits. Saving a subscription does not guarantee
                  continuous background checks or handset delivery, so keep checking the{" "}
                  <a href={OFFICIAL_CISIA_CALENDAR_URL} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                    official CISIA calendar
                  </a>
                  .
                </p>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--background)] p-5 sm:p-7">
                {alertSubmitted ? (
                  <div data-testid="alert-success">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 aria-hidden="true" className="mt-0.5 h-6 w-6 shrink-0 text-[var(--status-success-fg)]" />
                      <div>
                        <h3 className="font-display text-xl font-bold text-[var(--foreground)]">Subscription active</h3>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">{alertConfirmationMsg}</p>
                        {!alertDeliveryOk && alertDeliveryError && (
                          <p className="mt-1 text-xs text-[var(--muted-foreground)]">Provider note: {alertDeliveryError}</p>
                        )}
                      </div>
                    </div>

                    <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
                      <label htmlFor="unsubscribe-phone" className="block text-sm font-semibold text-[var(--foreground)]">
                        Turn off alerts
                      </label>
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]">Confirm the number you registered.</p>
                      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                        <input
                          id="unsubscribe-phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          value={alertPhone}
                          onChange={(e) => setAlertPhone(e.target.value)}
                          placeholder="e.g. 017XXXXXXXX or +88017XXXXXXXX"
                          className={`${fieldClass} sm:flex-1`}
                        />
                        <button type="button" onClick={handleUnsubscribe} disabled={isAlertSending} className={`${secondaryButton} min-h-12`}>
                          {isAlertSending ? "Updating…" : "Turn off alerts"}
                        </button>
                      </div>
                      {alertError && (
                        <p role="alert" className="mt-3 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger-fg)]">
                          {alertError}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleAlertSubmit} className="space-y-5" noValidate aria-describedby={alertError ? "alert-form-error" : undefined}>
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
                      <label htmlFor="alert-phone" className="block text-sm font-semibold text-[var(--foreground)]">
                        WhatsApp number <span className="font-normal text-[var(--muted-foreground)]">(required)</span>
                      </label>
                      <input
                        id="alert-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        required
                        value={alertPhone}
                        onChange={(e) => setAlertPhone(e.target.value)}
                        placeholder="017XXXXXXXX or +88017XXXXXXXX"
                        aria-describedby="alert-phone-help"
                        className={`mt-1.5 ${fieldClass}`}
                      />
                      <p id="alert-phone-help" className="mt-1.5 text-xs leading-relaxed text-[var(--muted-foreground)]">
                        {PHONE_FORMAT_HELP_TEXT}
                      </p>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label htmlFor="alert-name" className="block text-sm font-semibold text-[var(--foreground)]">
                          Full name <span className="font-normal text-[var(--muted-foreground)]">(optional)</span>
                        </label>
                        <input
                          id="alert-name"
                          type="text"
                          autoComplete="name"
                          value={alertName}
                          onChange={(e) => setAlertName(e.target.value)}
                          placeholder="e.g. Tanvir Ahmed"
                          className={`mt-1.5 ${fieldClass}`}
                        />
                      </div>
                      <div>
                        <label htmlFor="alert-email" className="block text-sm font-semibold text-[var(--foreground)]">
                          Email <span className="font-normal text-[var(--muted-foreground)]">(optional)</span>
                        </label>
                        <input
                          id="alert-email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          value={alertEmail}
                          onChange={(e) => setAlertEmail(e.target.value)}
                          placeholder="you@example.com"
                          className={`mt-1.5 ${fieldClass}`}
                        />
                      </div>
                    </div>

                    <label className="flex cursor-pointer items-start gap-3 rounded-xl bg-[var(--surface)] p-4 text-sm leading-relaxed text-[var(--foreground)]">
                      <input
                        type="checkbox"
                        checked={alertConsent}
                        onChange={(e) => setAlertConsent(e.target.checked)}
                        className={`mt-0.5 h-5 w-5 shrink-0 accent-[var(--primary)] ${focusRing}`}
                      />
                      <span>
                        I agree to receive opt-in WhatsApp CEnT-S seat alerts from Euro-Bangla Student Helpline. I
                        understand API acceptance does not guarantee handset delivery.
                      </span>
                    </label>

                    {alertError && (
                      <p
                        id="alert-form-error"
                        role="alert"
                        className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger-fg)]"
                      >
                        {alertError}
                      </p>
                    )}

                    <div>
                      <button type="submit" disabled={isSubmittingAlert} className={`${primaryButton} w-full`}>
                        <WhatsAppIcon className="h-4 w-4" />
                        {isSubmittingAlert ? "Saving subscription…" : "Turn on free seat alerts"}
                      </button>
                      <p className="mt-2 text-center text-xs text-[var(--muted-foreground)]">
                        Free. You can turn off alerts at any time from this page.
                      </p>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>
        </PageContainer>
      </PageSection>

      {/* 03 — Programme check */}
      <PageSection surface="canvas" aria-labelledby="lookup-title">
        <PageContainer>
          <Chapter
            id="lookup-title"
            index="03"
            kicker="Before you pay"
            title="Check that your programme accepts CEnT-S."
            description={
              <>
                Reference notes from our {VALIDATOR_UNIVERSITIES.length}-university directory. They do not confirm
                CEnT-S acceptance for a specific degree or live @CASA seats.
              </>
            }
          />
          <div className="mt-8 grid gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6 md:grid-cols-2">
            <div className="space-y-4">
              <div>
                <label htmlFor="validator-uni" className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">
                  Italian public university
                </label>
                <select id="validator-uni" value={validatorTargetUni} onChange={(e) => setValidatorTargetUni(e.target.value)} className={fieldClass}>
                  {VALIDATOR_UNIVERSITIES.map((u) => (
                    <option key={u.slug} value={u.name}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="validator-field" className="mb-1.5 block text-sm font-semibold text-[var(--foreground)]">
                  Field of study
                </label>
                <select id="validator-field" value={validatorTargetField} onChange={(e) => setValidatorTargetField(e.target.value)} className={fieldClass}>
                  {TARGET_FIELDS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.requiredTest})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-xl bg-[var(--surface-subtle)] p-5" aria-live="polite">
              {currentSelectedField.group === "Medicine" ? (
                <>
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--status-danger-fg)]">IMAT required, not CEnT-S</p>
                  <h3 className="mt-2 font-display text-lg font-bold text-[var(--foreground)]">Medicine &amp; Surgery uses the national IMAT</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">
                    English-taught single-cycle Medicine &amp; Surgery programmes use the national IMAT exam rather than CEnT-S.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--primary-text)]">Check the programme call</p>
                  <h3 className="mt-2 font-display text-lg font-bold text-[var(--foreground)]">{currentSelectedUni.name}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">
                    Recorded Bachelor&apos;s test note:{" "}
                    <strong className="text-[var(--foreground)]">{currentSelectedUni.testRule}</strong>
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
                    Confirm whether your degree accepts CEnT-S, TOLC or a local exam in the official <em>bando</em> before
                    paying the €55 CISIA fee.
                  </p>
                </>
              )}
              <Link to="/universities/$slug" params={{ slug: currentSelectedUni.slug }} className={`${textLink} mt-2`}>
                Open {currentSelectedUni.name} <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <ul className="mt-6 grid gap-6 md:grid-cols-3">
            {[
              {
                icon: BookOpen,
                t: "What is CEnT-S?",
                d: "Administered by CISIA in English, CEnT-S is used by participating Italian public universities for selected English-taught degree admissions.",
              },
              {
                icon: ShieldCheck,
                t: "Remote @CASA setup",
                d: "@CASA sessions require a laptop running Safe Exam Browser (SEB) with webcam plus a smartphone on Zoom providing a 360° room view to the proctor.",
              },
              {
                icon: AlertCircle,
                t: "A score is not admission",
                d: "A CEnT-S score alone does not guarantee admission; each university sets its own minimum score, ranking rules and deadline in its official call.",
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <li key={f.t} className="border-t-2 border-[var(--primary)] pt-4">
                  <Icon aria-hidden="true" className="h-5 w-5 text-[var(--primary-text)]" />
                  <h3 className="mt-3 font-display text-base font-bold text-[var(--foreground)]">{f.t}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--muted-foreground)]">{f.d}</p>
                </li>
              );
            })}
          </ul>
        </PageContainer>
      </PageSection>

      {/* 04 — Next steps */}
      <PageSection surface="white" bordered aria-labelledby="cents-next">
        <PageContainer className="space-y-10">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 id="cents-next" className="font-display text-2xl font-extrabold text-[var(--foreground)]">
                Plan your exam and admission timeline
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm text-[var(--muted-foreground)]">
                Compare university deadlines, check Bachelor&apos;s test requirements, or talk it through with an adviser.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/consultation" className={primaryButton}>
                Book consultation <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
              <Link to="/deadlines" className={secondaryButton}>
                Admission deadlines
              </Link>
            </div>
          </div>
          <MorePlatformTools currentPath="/cents-seat-tracker" />
        </PageContainer>
      </PageSection>
    </div>
  );
}
