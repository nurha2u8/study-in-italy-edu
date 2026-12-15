import { createFileRoute, Link } from "@tanstack/react-router";
import { AdminReviewModeration } from "@/components/admin/AdminReviewModeration";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { universities, type University } from "@/data/universities";
import { callsQuery, sourceCallsQuery } from "@/lib/calls";
import { sortCalls, callStatus, getLiveUniversityFee } from "@/lib/deadlines";
import { anchorIdForRound, buildOverridePayload, DEFAULT_OVERRIDE_LEVEL, unanchoredSaveBlocker } from "@/lib/deadline-override-form";
import { resolveAdminOverride } from "@/lib/deadline-overrides-public";
import { isSourceAnchorId } from "@/lib/deadline-source-anchor";
import type { CallRow } from "@/lib/deadlines";
import { ALL_MANAGED_ROUTES } from "@/lib/page-hero-defaults";
import {
  DEFAULT_FULL_CMS_SNAPSHOT,
  resolvePageHeroConfig,
  type FullCmsSnapshot,
  type BlogPostRecord,
  type DeadlineOverrideRecord,
} from "@/lib/admin-cms";
import { StudentStore, type CoAdminUser, type PaidStudent } from "@/lib/student-store";
import { VisitorReport } from "@/components/VisitorReport";
import { AdminAccountsAndPortalModule } from "@/components/admin/AdminAccountsAndPortalModule";
import { Ambient3DBackdrop } from "@/components/motion";
import {
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Building2,
  FileText,
  WhatsAppIcon,
  Globe2,
  Coins,
  User,
  Search,
  Plus,
  Trash2,
  Download,
  Sparkles,
} from "@/components/Icons";

export const Route = createFileRoute("/admin")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Full-Site Command Center & CMS | Euro-Bangla" },
      {
        name: "description",
        content:
          "Administrative Command Center: live page videos, university fees, deadlines sync, blog CMS, CEnT-S WhatsApp alerts, and student operations.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

type AdminModule =
  | "overview"
  | "accounts"
  | "pages"
  | "universities"
  | "deadlines"
  | "blog"
  | "cents"
  | "operations"
  | "settings";

const VIDEO_PRESETS = [
  { label: "Homepage Courtyard Loop", video: "/media/home-hero-loop.mp4", poster: "/media/home-hero-poster.jpg" },
  { label: "Deadlines Admissions Loop", video: "/media/deadlines-loop.mp4", poster: "/media/deadlines-poster.jpg" },
  { label: "CEnT-S Exam Hall Loop", video: "/media/cents-exam-loop.mp4", poster: "/media/cents-exam-poster.jpg" },
  { label: "Universities Campus Loop", video: "/media/universities-loop.mp4", poster: "/media/universities-poster.jpg" },
  { label: "Library Study Loop", video: "/media/library-loop.mp4", poster: "/media/library-poster.jpg" },
  { label: "Blog Dossier Loop", video: "/media/blog-dossier-loop.mp4", poster: "/media/blog-dossier-poster.jpg" },
  { label: "Reviews & Success Loop", video: "/media/reviews-loop.mp4", poster: "/media/reviews-poster.jpg" },
];

const MODULES: { id: AdminModule; label: string; badge?: string }[] = [
  { id: "overview", label: "Dashboard & Health" },
  { id: "accounts", label: "Accounts & Portal Control" },
  { id: "pages", label: "Pages & Video Heroes", badge: String(ALL_MANAGED_ROUTES.length) },
  { id: "universities", label: "Universities & Fees", badge: String(universities.length) },
  { id: "deadlines", label: "Deadlines & Calls" },
  { id: "blog", label: "Blog & Dossier CMS" },
  { id: "cents", label: "CEnT-S & WhatsApp" },
  { id: "operations", label: "Students & Visitors" },
  { id: "settings", label: "Global Settings" },
];

function AdminPage() {
  const [staffSession, setStaffSession] = useState<CoAdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/portal/me", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: any) => {
        if (!active) return;
        if (!data || !data.ok || data.role === "student") {
          window.location.replace("/login");
          return;
        }
        setStaffSession({
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role || "Super Admin",
          phone: data.user.phone || "",
          status: "Active",
          createdAt: "",
        });
        StudentStore.syncWithServer().catch(() => {});
        StudentStore.syncStaffFromServer().catch(() => {});
        setLoading(false);
      })
      .catch(() => {
        if (active) window.location.replace("/login");
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="flex items-center gap-2 text-xs font-bold text-[#4B5563]">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#D96B27] border-t-transparent" />
          <span>Verifying administrative authorization…</span>
        </div>
      </div>
    );
  }

  if (!staffSession) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
        <div className="luxury-glass-card rounded-3xl p-8 text-center max-w-md w-full">
          <ShieldCheck className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="mt-3 text-xl font-extrabold text-[#111827]">Restricted Administrative Area</h1>
          <p className="mt-2 text-xs text-[#4B5563]">Redirecting to the secure login gateway…</p>
          <Link to="/login" className="luxury-primary-cta mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold text-white">
            <span>Go to Portal Login</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AdminCommandCenter
      staff={staffSession}
      onLogout={async () => {
        try {
          await fetch("/api/portal/logout", { method: "POST" });
        } catch {
          // ignore
        }
        StudentStore.staffLogout();
        window.location.replace("/login");
      }}
    />
  );
}

function AdminCommandCenter({
  staff,
  onLogout,
}: {
  staff: CoAdminUser;
  onLogout: () => void;
}) {
  const qc = useQueryClient();
  const [activeMod, setActiveMod] = useState<AdminModule>("overview");
  const [toast, setToast] = useState<{ type: "ok" | "err"; msg: string } | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const notify = (type: "ok" | "err", msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 5000);
  };

  // Fetch overview + admin CMS snapshot
  const overviewQuery = useQuery({
    queryKey: ["admin-overview"],
    queryFn: async () => {
      const res = await fetch("/api/admin/overview", { credentials: "include" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return (await res.json()) as {
        ok: boolean;
        snapshot: FullCmsSnapshot;
        stats: {
          activeSubscribers: number;
          consultationLeads: number;
          syncedCalls: number;
          lastDeadlineSync: string | null;
        };
      };
    },
    staleTime: 15_000,
  });

  const hookCheckQuery = useQuery({
    queryKey: ["admin-hook-check"],
    queryFn: async () => {
      const res = await fetch("/api/seat-alerts/hook-check?live=1");
      return (await res.json()) as any;
    },
    staleTime: 30_000,
  });

  const subscribersQuery = useQuery({
    queryKey: ["admin-subscribers"],
    queryFn: async () => {
      const res = await fetch("/api/admin/subscribers", { credentials: "include" });
      if (!res.ok) return { subscribers: [] };
      return (await res.json()) as { subscribers: any[] };
    },
    enabled: activeMod === "cents" || activeMod === "overview",
  });

  const { data: calls = [] } = useQuery(callsQuery);
  // Source rounds before admin overrides: corrections are anchored to these, and each saved override's
  // status (applied, new round, detached) is worked out against them.
  const { data: sourceCalls = [] } = useQuery({ ...sourceCallsQuery, enabled: activeMod === "deadlines" });
  const snapshot = overviewQuery.data?.snapshot ?? DEFAULT_FULL_CMS_SNAPSHOT;
  const stats = overviewQuery.data?.stats;

  const refreshAll = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["admin-overview"] }),
      qc.invalidateQueries({ queryKey: ["cms-full"] }),
      qc.invalidateQueries({ queryKey: ["cms-config"] }),
      qc.invalidateQueries({ queryKey: ["calls"] }),
      qc.invalidateQueries({ queryKey: ["calls-source"] }),
      qc.invalidateQueries({ queryKey: ["admin-hook-check"] }),
      qc.invalidateQueries({ queryKey: ["admin-subscribers"] }),
    ]);
  };

  // --- Module 2 State: Pages & Live Video ---
  const [selectedRoute, setSelectedRoute] = useState<string>("/");
  const currentHero = resolvePageHeroConfig(selectedRoute, snapshot.pageConfigs);
  const [pageForm, setPageForm] = useState({
    eyebrow: currentHero.eyebrow,
    title: currentHero.title,
    subtitle: currentHero.subtitle,
    cta_label: currentHero.ctaLabel || "",
    cta_href: currentHero.ctaHref || "",
    video_url: currentHero.videoUrl,
    poster_url: currentHero.posterUrl,
    video_enabled: currentHero.videoEnabled,
    custom_notice: currentHero.customNotice,
    is_published: currentHero.isPublished,
  });

  useEffect(() => {
    const cfg = resolvePageHeroConfig(selectedRoute, snapshot.pageConfigs);
    setPageForm({
      eyebrow: cfg.eyebrow,
      title: cfg.title,
      subtitle: cfg.subtitle,
      cta_label: cfg.ctaLabel || "",
      cta_href: cfg.ctaHref || "",
      video_url: cfg.videoUrl,
      poster_url: cfg.posterUrl,
      video_enabled: cfg.videoEnabled,
      custom_notice: cfg.customNotice,
      is_published: cfg.isPublished,
    });
  }, [selectedRoute, snapshot.pageConfigs]);

  // --- Module 3 State: Universities & Fees ---
  const [uniSearch, setUniSearch] = useState("");
  const [editingUni, setEditingUni] = useState<University | null>(universities[0] ?? null);
  const [uniForm, setUniForm] = useState({
    fee: "",
    english: "",
    cgpa: "",
    portal_url: "",
    dsu_agency: "",
    featured: false,
    custom_description: "",
    campus_image: "",
  });

  useEffect(() => {
    if (!editingUni) return;
    const ov = snapshot.universityOverrides[editingUni.slug];
    const liveFee = getLiveUniversityFee(editingUni.slug, editingUni.fee, calls);
    setUniForm({
      fee: ov?.fee || liveFee.label || editingUni.fee,
      english: ov?.english || editingUni.english,
      cgpa: ov?.cgpa || editingUni.cgpa,
      portal_url: ov?.portal_url || editingUni.source_url || editingUni.website,
      dsu_agency: ov?.dsu_agency || "",
      featured: ov?.featured ?? false,
      custom_description: ov?.custom_description || "",
      campus_image: ov?.campus_image || `/images/universities/${editingUni.slug}.jpg`,
    });
  }, [editingUni, snapshot.universityOverrides, calls]);

  // --- Module 4 State: Deadline Overrides ---
  const [dlSearch, setDlSearch] = useState("");
  const [dlForm, setDlForm] = useState<Omit<DeadlineOverrideRecord, "updated_at">>({
    id: "",
    university_slug: universities[0]?.slug ?? "padova",
    call_name: "Custom Intake Call",
    // Replaced on save by the level of the round being corrected (see buildOverridePayload).
    level: DEFAULT_OVERRIDE_LEVEL,
    open_date: "",
    close_date: "",
    fee: "€30",
    portal_url: "",
    status: "Open",
    notes: "",
    hidden: false,
  });

  /** The source round an anchored correction in the form belongs to (shown instead of university/call). */
  const [dlTarget, setDlTarget] = useState<CallRow | null>(null);
  /** A detached or ambiguous override being re-anchored: its values carry over, and it is removed once the new one is saved. */
  const [dlReanchor, setDlReanchor] = useState<DeadlineOverrideRecord | null>(null);
  const resetDlForm = () => {
    setDlForm({
      id: "",
      university_slug: universities[0]?.slug ?? "padova",
      call_name: "Custom Intake Call",
      level: DEFAULT_OVERRIDE_LEVEL,
      open_date: "",
      close_date: "",
      fee: "€30",
      portal_url: "",
      status: "Open",
      notes: "",
      hidden: false,
    });
    setDlTarget(null);
    setDlReanchor(null);
  };
  const correctRound = (round: CallRow) => {
    const anchor = anchorIdForRound(sourceCalls, round);
    if (!anchor.ok) {
      notify("err", anchor.reason);
      return;
    }
    const from = dlReanchor;
    setDlForm({
      id: anchor.id,
      university_slug: round.university_slug,
      call_name: round.call_name,
      level: round.level,
      open_date: from?.open_date || round.open_date || "",
      close_date: from?.close_date || round.close_date || "",
      fee: from?.fee || round.fee || "",
      portal_url: from?.portal_url || round.portal_url || "",
      status: from?.status || "Open",
      notes: from?.notes || "",
      hidden: from?.hidden ?? false,
    });
    setDlTarget(round);
    if (typeof document !== "undefined") document.getElementById("deadline-override-form")?.scrollIntoView({ block: "nearest" });
  };
  const overrideStatuses = useMemo(
    () => snapshot.deadlineOverrides.map((ov) => ({ ov, resolution: resolveAdminOverride(sourceCalls, ov) })),
    [snapshot.deadlineOverrides, sourceCalls]
  );

  // --- Module 5 State: Blog CMS ---
  const [blogForm, setBlogForm] = useState<Omit<BlogPostRecord, "updated_at">>({
    slug: "",
    title: "",
    category: "Admissions 2026/27",
    summary: "",
    body_markdown: "",
    cover_image: "/media/blog-featured-guide.jpg",
    reading_time_min: 5,
    is_published: true,
  });

  // --- Module 6 State: Subscribers ---
  const [subSearch, setSubSearch] = useState("");

  // --- Module 8 State: Site Settings ---
  const [settingsForm, setSettingsForm] = useState(snapshot.siteSettings);
  useEffect(() => {
    setSettingsForm(snapshot.siteSettings);
  }, [snapshot.siteSettings]);

  const filteredUnis = useMemo(() => {
    const q = uniSearch.trim().toLowerCase();
    if (!q) return universities;
    return universities.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        u.slug.toLowerCase().includes(q)
    );
  }, [uniSearch]);

  const sortedCalls = useMemo(() => {
    const q = dlSearch.trim().toLowerCase();
    const list = sortCalls(sourceCalls);
    if (!q) return list.slice(0, 60);
    return list
      .filter(
        (c) =>
          c.university_slug.toLowerCase().includes(q) ||
          (c.university_name || "").toLowerCase().includes(q) ||
          c.call_name.toLowerCase().includes(q)
      )
      .slice(0, 60);
  }, [sourceCalls, dlSearch]);

  const students: PaidStudent[] = useMemo(() => StudentStore.getStudents(), [activeMod]);

  const runAction = async (key: string, fn: () => Promise<void>) => {
    setBusyAction(key);
    try {
      await fn();
    } catch (err) {
      notify("err", err instanceof Error ? err.message : "Action failed");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-[#FAF9F6] text-[#111827] pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="slate" className="-z-10" />
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#111827]/10 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 sm:px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#111827] text-white">
              <ShieldCheck className="h-5 w-5 text-[#10B981]" />
            </span>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-extrabold text-[#111827] truncate">
                Euro-Bangla Command Center
              </h1>
              <p className="text-xs text-[#4B5563] truncate">
                {staff.name} ({staff.role})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/"
              className="min-h-[44px] inline-flex items-center rounded-full border border-[#111827]/15 bg-white px-3.5 py-2 text-xs sm:text-sm font-bold text-[#111827] hover:border-[#D96B27]"
            >
              View Site ↗
            </Link>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] rounded-full bg-[#111827] px-3.5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#1f2937]"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="mx-auto max-w-7xl px-4 pt-4">
          <div
            role="status"
            className={`rounded-2xl border px-4 py-3 text-xs font-bold flex items-center gap-2 ${
              toast.type === "ok"
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-red-300 bg-red-50 text-red-900"
            }`}
          >
            {toast.type === "ok" ? <CheckCircle2 className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
            <span>{toast.msg}</span>
          </div>
        </div>
      )}

      <div className="mx-auto w-full max-w-7xl px-3 sm:px-4 pt-5">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Responsive Sidebar / Mobile Tab Strip */}
          <aside className="min-w-0 w-full lg:col-span-3">
            <nav
              aria-label="Admin modules"
              className="flex w-full flex-nowrap overflow-x-auto no-scrollbar gap-2 pb-2 lg:pb-0 lg:flex-col lg:sticky lg:top-20"
            >
              {MODULES.filter((m) => {
                const roleLower = String(staff.role || "").toLowerCase();
                const isCons = roleLower.includes("consultant") || roleLower.includes("counselor");
                return !isCons || m.id === "accounts" || m.id === "operations";
              }).map((m) => {
                const active = activeMod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveMod(m.id)}
                    className={`flex min-h-[44px] shrink-0 items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold transition text-left ${
                      active
                        ? "bg-[#111827] text-white shadow-sm"
                        : "border border-[#111827]/10 bg-white text-[#4B5563] hover:border-[#D96B27]/50 hover:text-[#111827]"
                    }`}
                  >
                    <span>{m.label}</span>
                    {m.badge && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] ${
                          active ? "bg-white/20 text-white" : "bg-[#FAF9F6] text-[#111827]"
                        }`}
                      >
                        {m.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Workspace */}
          <section className="lg:col-span-9 space-y-6 min-w-0">
            {activeMod === "accounts" && (
              <AdminAccountsAndPortalModule
                isConsultant={
                  String(staff.role || "").toLowerCase().includes("consultant") ||
                  String(staff.role || "").toLowerCase().includes("counselor")
                }
                onNotify={notify}
              />
            )}

            {/* 1. LIVE DASHBOARD & SYSTEM HEALTH */}
            {activeMod === "overview" && (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="luxury-glass-card rounded-2xl p-5">
                    <p className="text-[11px] font-bold uppercase text-[#4B5563]">D1 Database</p>
                    <p className={`mt-1 text-xl font-black ${hookCheckQuery.data?.env?.hasDb ? "text-[#10B981]" : "text-amber-600"}`}>
                      {hookCheckQuery.isLoading
                        ? "Checking…"
                        : hookCheckQuery.data?.env?.hasDb
                          ? "Connected"
                          : "Not bound"}
                    </p>
                    <p className="mt-1 text-xs text-[#4B5563]">
                      {stats?.syncedCalls ?? 0} synced calls in D1
                    </p>
                  </div>
                  <div className="luxury-glass-card rounded-2xl p-5">
                    <p className="text-[11px] font-bold uppercase text-[#4B5563]">Meta WhatsApp API</p>
                    <p className={`mt-1 text-xl font-black ${hookCheckQuery.data?.metaConnected ? "text-[#10B981]" : "text-[#111827]"}`}>
                      {hookCheckQuery.isLoading
                        ? "Checking…"
                        : hookCheckQuery.data?.metaConnected
                          ? "Connected"
                          : "Not configured"}
                    </p>
                    <p className="mt-1 text-xs text-[#4B5563]">
                      {stats?.activeSubscribers ?? 0} active subscribers
                    </p>
                  </div>
                  <div className="luxury-glass-card rounded-2xl p-5">
                    <p className="text-[11px] font-bold uppercase text-[#4B5563]">CISIA @CASA Seats</p>
                    <p className="mt-1 text-xl font-black text-[#D96B27]">
                      {hookCheckQuery.data?.cents?.openCount ?? 0} Open / {hookCheckQuery.data?.cents?.totalSessions ?? 0}
                    </p>
                    <p className="mt-1 text-xs text-[#4B5563]">
                      Source: {hookCheckQuery.data?.cents?.source && hookCheckQuery.data.cents.source !== "none" ? hookCheckQuery.data.cents.source : "Unavailable"}
                    </p>
                  </div>
                  <div className="luxury-glass-card rounded-2xl p-5">
                    <p className="text-[11px] font-bold uppercase text-[#4B5563]">CMS &amp; Leads</p>
                    <p className="mt-1 text-xl font-black text-[#111827]">
                      {Object.keys(snapshot.pageConfigs).length} Pages Overridden
                    </p>
                    <p className="mt-1 text-xs text-[#4B5563]">
                      {stats?.consultationLeads ?? 0} consultation leads
                    </p>
                  </div>
                </div>

                <div className="luxury-glass-card rounded-3xl p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#111827]">Instant Operations</h2>
                      <p className="text-xs text-[#4B5563]">
                        Deadline source: <span className="font-semibold">abroadwithshariar.com/italian-university-list/</span> (Manual sync active; 6h auto-cron blocked by Workers Free 5-cron limit)
                      </p>
                      <p className="text-xs text-[#4B5563] mt-0.5">
                        Last deadline sync: {stats?.lastDeadlineSync ? new Date(stats.lastDeadlineSync).toLocaleString("en-GB") : "Not recorded (using fallback/live)"}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runAction("sync-deadlines", async () => {
                          const res = await fetch("/api/admin/actions/sync-deadlines", { method: "POST" });
                          const d = (await res.json()) as any;
                          await refreshAll();
                          notify(
                            d.ok ? "ok" : "err",
                            d.ok
                              ? `Synced ${d.outcome?.calls ?? 0} rounds across ${d.outcome?.universities ?? 0} universities (${d.outcome?.matchedUniversities ?? "?"} matched, ${d.outcome?.unmatchedUniversities ?? 0} unmatched)`
                              : d.outcome?.error || "Sync failed"
                          );
                        })
                      }
                      className="luxury-primary-cta min-h-[44px] rounded-full px-5 py-2 text-xs font-bold text-white"
                    >
                      {busyAction === "sync-deadlines" ? "Syncing…" : "Sync Deadlines Now"}
                    </button>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runAction("check-seats", async () => {
                          const res = await fetch("/api/admin/actions/check-seats", { method: "POST" });
                          const d = (await res.json()) as any;
                          await refreshAll();
                          notify("ok", `Checked CISIA: ${d.summary?.newlyAvailableCount ?? 0} newly open, ${d.summary?.subscribersAlerted ?? 0} alerted.`);
                        })
                      }
                      className="min-h-[44px] rounded-full border border-[#111827]/15 bg-white px-5 py-2 text-xs font-bold text-[#111827] hover:border-[#D96B27]"
                    >
                      {busyAction === "check-seats" ? "Checking CISIA…" : "Check CISIA Seats Now"}
                    </button>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() =>
                        runAction("clear-cache", async () => {
                          await refreshAll();
                          notify("ok", "All client & admin query caches refreshed.");
                        })
                      }
                      className="min-h-[44px] rounded-full border border-[#111827]/15 bg-[#FAF9F6] px-5 py-2 text-xs font-bold text-[#111827]"
                    >
                      Clear Cache &amp; Reload
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 2. PAGES & LIVE VIDEO MANAGER */}
            {activeMod === "pages" && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-4 luxury-glass-card rounded-3xl p-4 space-y-1.5 max-h-[620px] overflow-y-auto">
                  <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wider text-[#D96B27]">
                    All {ALL_MANAGED_ROUTES.length} Site Routes
                  </p>
                  {ALL_MANAGED_ROUTES.map((r) => {
                    const active = selectedRoute === r.routePath;
                    const hasOv = Boolean(snapshot.pageConfigs[r.routePath]);
                    return (
                      <button
                        key={r.routePath}
                        type="button"
                        onClick={() => setSelectedRoute(r.routePath)}
                        className={`w-full rounded-xl px-3 py-2 text-left text-xs transition flex items-center justify-between ${
                          active
                            ? "bg-[#111827] text-white font-bold"
                            : "hover:bg-[#FAF9F6] text-[#111827]"
                        }`}
                      >
                        <span className="truncate">{r.label} ({r.routePath})</span>
                        {hasOv && <span className="ml-2 h-2 w-2 shrink-0 rounded-full bg-[#10B981]" />}
                      </button>
                    );
                  })}
                </div>

                <div className="lg:col-span-8 luxury-glass-card rounded-3xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#111827]/10 pb-3">
                    <div>
                      <h2 className="text-lg font-extrabold text-[#111827]">Edit Route: {selectedRoute}</h2>
                      <p className="text-xs text-[#4B5563]">Changes save to D1 and update the live page hero.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        runAction("reset-page", async () => {
                          await fetch(`/api/admin/page-configs?route_path=${encodeURIComponent(selectedRoute)}`, {
                            method: "DELETE",
                          });
                          await refreshAll();
                          notify("ok", `Reset ${selectedRoute} to default.`);
                        })
                      }
                      className="rounded-full border border-[#111827]/15 px-3.5 py-1.5 text-xs font-bold text-[#4B5563] hover:text-red-600"
                    >
                      Reset Default
                    </button>
                  </div>

                  {/* Quick Video Preset Picker */}
                  <div>
                    <label className="block text-xs font-bold text-[#111827] mb-1.5">
                      Quick-Assign Google Flow / Ambient Video Preset
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {VIDEO_PRESETS.map((p) => (
                        <button
                          key={p.video}
                          type="button"
                          onClick={() => setPageForm((f) => ({ ...f, video_url: p.video, poster_url: p.poster }))}
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold border ${
                            pageForm.video_url === p.video
                              ? "bg-[#D96B27] text-white border-[#D96B27]"
                              : "bg-white text-[#111827] border-[#111827]/15"
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <label className="font-semibold">
                      Eyebrow Badge
                      <input
                        className="mt-1 w-full rounded-xl border px-3 py-2"
                        value={pageForm.eyebrow}
                        onChange={(e) => setPageForm({ ...pageForm, eyebrow: e.target.value })}
                      />
                    </label>
                    <label className="font-semibold">
                      Title (Hero Heading)
                      <input
                        className="mt-1 w-full rounded-xl border px-3 py-2"
                        value={pageForm.title}
                        onChange={(e) => setPageForm({ ...pageForm, title: e.target.value })}
                      />
                    </label>
                    <label className="font-semibold sm:col-span-2">
                      Subtitle
                      <textarea
                        rows={2}
                        className="mt-1 w-full rounded-xl border px-3 py-2"
                        value={pageForm.subtitle}
                        onChange={(e) => setPageForm({ ...pageForm, subtitle: e.target.value })}
                      />
                    </label>
                    <label className="font-semibold">
                      Video URL (.mp4)
                      <input
                        className="mt-1 w-full rounded-xl border px-3 py-2"
                        value={pageForm.video_url}
                        onChange={(e) => setPageForm({ ...pageForm, video_url: e.target.value })}
                      />
                    </label>
                    <label className="font-semibold">
                      Poster Image URL (.jpg)
                      <input
                        className="mt-1 w-full rounded-xl border px-3 py-2"
                        value={pageForm.poster_url}
                        onChange={(e) => setPageForm({ ...pageForm, poster_url: e.target.value })}
                      />
                    </label>
                    <label className="font-semibold">
                      CTA Button Label
                      <input
                        className="mt-1 w-full rounded-xl border px-3 py-2"
                        value={pageForm.cta_label}
                        onChange={(e) => setPageForm({ ...pageForm, cta_label: e.target.value })}
                      />
                    </label>
                    <label className="font-semibold">
                      CTA Button Link
                      <input
                        className="mt-1 w-full rounded-xl border px-3 py-2"
                        value={pageForm.cta_href}
                        onChange={(e) => setPageForm({ ...pageForm, cta_href: e.target.value })}
                      />
                    </label>
                    <label className="font-semibold sm:col-span-2">
                      Custom Page Notice (Optional Banner)
                      <input
                        className="mt-1 w-full rounded-xl border px-3 py-2"
                        value={pageForm.custom_notice}
                        onChange={(e) => setPageForm({ ...pageForm, custom_notice: e.target.value })}
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 text-xs font-bold">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={pageForm.video_enabled}
                        onChange={(e) => setPageForm({ ...pageForm, video_enabled: e.target.checked })}
                      />
                      <span>Video Background Enabled</span>
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={pageForm.is_published}
                        onChange={(e) => setPageForm({ ...pageForm, is_published: e.target.checked })}
                      />
                      <span>Page Published</span>
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() =>
                      runAction("save-page", async () => {
                        const res = await fetch("/api/admin/page-configs", {
                          method: "PUT",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ route_path: selectedRoute, ...pageForm }),
                        });
                        if (!res.ok) throw new Error("Failed to save page config");
                        await refreshAll();
                        notify("ok", `Saved live hero config for ${selectedRoute}`);
                      })
                    }
                    className="luxury-primary-cta min-h-[44px] rounded-full px-6 py-2.5 text-xs font-bold text-white"
                  >
                    Save Route Config
                  </button>
                </div>
              </div>
            )}

            {/* 3. UNIVERSITIES & FEES EDITOR */}
            {activeMod === "universities" && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5 luxury-glass-card rounded-3xl p-4 space-y-3">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#4B5563]" />
                    <input
                      value={uniSearch}
                      onChange={(e) => setUniSearch(e.target.value)}
                      placeholder="Filter 47 universities…"
                      className="w-full rounded-full border bg-white pl-9 pr-3 py-2 text-xs"
                    />
                  </div>
                  <div className="max-h-[540px] overflow-y-auto space-y-1.5">
                    {filteredUnis.map((u) => {
                      const active = editingUni?.slug === u.slug;
                      const ov = snapshot.universityOverrides[u.slug];
                      return (
                        <button
                          key={u.slug}
                          type="button"
                          onClick={() => setEditingUni(u)}
                          className={`w-full rounded-xl px-3 py-2 text-left text-xs flex items-center justify-between ${
                            active ? "bg-[#111827] text-white font-bold" : "hover:bg-[#FAF9F6]"
                          }`}
                        >
                          <span className="truncate">{u.name}</span>
                          <span className="ml-2 shrink-0 text-[10px] opacity-80">
                            {ov?.fee || getLiveUniversityFee(u.slug, u.fee, calls).label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {editingUni && (
                  <div className="lg:col-span-7 luxury-glass-card rounded-3xl p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-[#111827]/10 pb-3">
                      <div>
                        <h2 className="text-lg font-extrabold text-[#111827]">{editingUni.name}</h2>
                        <p className="text-xs text-[#4B5563]">{editingUni.city}, {editingUni.region}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          runAction("reset-uni", async () => {
                            await fetch(`/api/admin/university-overrides?slug=${encodeURIComponent(editingUni.slug)}`, {
                              method: "DELETE",
                            });
                            await refreshAll();
                            notify("ok", `Cleared overrides for ${editingUni.name}`);
                          })
                        }
                        className="rounded-full border px-3 py-1.5 text-xs font-bold text-[#4B5563] hover:text-red-600"
                      >
                        Reset Override
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 text-xs">
                      <label className="font-semibold">
                        Application Fee Override
                        <input className="mt-1 w-full rounded-xl border px-3 py-2" value={uniForm.fee} onChange={(e) => setUniForm({ ...uniForm, fee: e.target.value })} />
                      </label>
                      <label className="font-semibold">
                        Master&apos;s CGPA Cutoff
                        <input className="mt-1 w-full rounded-xl border px-3 py-2" value={uniForm.cgpa} onChange={(e) => setUniForm({ ...uniForm, cgpa: e.target.value })} />
                      </label>
                      <label className="font-semibold sm:col-span-2">
                        IELTS / MOI Rules
                        <input className="mt-1 w-full rounded-xl border px-3 py-2" value={uniForm.english} onChange={(e) => setUniForm({ ...uniForm, english: e.target.value })} />
                      </label>
                      <label className="font-semibold sm:col-span-2">
                        Official Portal URL
                        <input className="mt-1 w-full rounded-xl border px-3 py-2" value={uniForm.portal_url} onChange={(e) => setUniForm({ ...uniForm, portal_url: e.target.value })} />
                      </label>
                      <label className="font-semibold">
                        DSU Agency Note
                        <input className="mt-1 w-full rounded-xl border px-3 py-2" value={uniForm.dsu_agency} onChange={(e) => setUniForm({ ...uniForm, dsu_agency: e.target.value })} />
                      </label>
                      <label className="font-semibold">
                        Campus Image URL
                        <input className="mt-1 w-full rounded-xl border px-3 py-2" value={uniForm.campus_image} onChange={(e) => setUniForm({ ...uniForm, campus_image: e.target.value })} />
                      </label>
                      <label className="font-semibold sm:col-span-2">
                        Custom Editorial Description
                        <textarea rows={3} className="mt-1 w-full rounded-xl border px-3 py-2" value={uniForm.custom_description} onChange={(e) => setUniForm({ ...uniForm, custom_description: e.target.value })} />
                      </label>
                    </div>

                    <label className="inline-flex items-center gap-2 text-xs font-bold">
                      <input type="checkbox" checked={uniForm.featured} onChange={(e) => setUniForm({ ...uniForm, featured: e.target.checked })} />
                      <span>Featured on Homepage</span>
                    </label>

                    <div>
                      <button
                        type="button"
                        disabled={busyAction !== null}
                        onClick={() =>
                          runAction("save-uni", async () => {
                            const res = await fetch("/api/admin/university-overrides", {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ slug: editingUni.slug, ...uniForm }),
                            });
                            if (!res.ok) throw new Error("Failed to save university override");
                            await refreshAll();
                            notify("ok", `Saved override for ${editingUni.name}`);
                          })
                        }
                        className="luxury-primary-cta min-h-[44px] rounded-full px-6 py-2.5 text-xs font-bold text-white"
                      >
                        Save University Override
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. DEADLINES & CALLS MANAGER */}
            {activeMod === "deadlines" && (
              <div className="space-y-6">
                <div className="luxury-glass-card rounded-3xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-[#111827]">Add / Override Admission Call</h2>
                    <button
                      type="button"
                      onClick={() =>
                        runAction("sync-dl-tab", async () => {
                          const res = await fetch("/api/admin/actions/sync-deadlines", { method: "POST" });
                          const d = (await res.json()) as any;
                          await refreshAll();
                          notify(
                            d.ok ? "ok" : "err",
                            d.ok
                              ? `Synced ${d.outcome?.calls ?? 0} rounds across ${d.outcome?.universities ?? 0} universities (${d.outcome?.unmatchedUniversities ?? 0} unmatched)`
                              : d.outcome?.error || "Sync failed"
                          );
                        })
                      }
                      className="rounded-full bg-[#111827] px-4 py-2 text-xs font-bold text-white"
                    >
                      Trigger Live Sync
                    </button>
                  </div>
                  {dlReanchor && !isSourceAnchorId(dlForm.id) && (
                    <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-[#111827]" data-testid="reanchor-hint">
                      Re-anchoring a saved correction: choose its current round with “Correct this round” in the list below.{" "}
                      <button type="button" className="font-bold underline" onClick={resetDlForm}>Cancel</button>
                    </p>
                  )}
                  {isSourceAnchorId(dlForm.id) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#111827]/15 bg-white px-3 py-2 text-xs" data-testid="correction-target">
                      <p>
                        <span className="font-bold">Correcting this round:</span> {dlTarget?.university_name || dlForm.university_slug} · {dlForm.call_name} · {dlForm.level}
                        {dlTarget?.open_date ? ` · opens ${dlTarget.open_date}` : ""}
                        <span className="block text-[#4B5563]">Its source identity stays fixed; change the dates, fee, portal or status below.</span>
                      </p>
                      <button type="button" className="rounded-full border px-3 py-1 font-bold" onClick={resetDlForm}>Cancel</button>
                    </div>
                  )}
                  <div id="deadline-override-form" className="grid gap-3 sm:grid-cols-3 text-xs">
                    {!isSourceAnchorId(dlForm.id) && (
                      <>
                        <select className="rounded-xl border px-3 py-2" value={dlForm.university_slug} onChange={(e) => setDlForm({ ...dlForm, university_slug: e.target.value })}>
                          {universities.map((u) => <option key={u.slug} value={u.slug}>{u.name}</option>)}
                        </select>
                        <input className="rounded-xl border px-3 py-2" placeholder="Call Name" value={dlForm.call_name} onChange={(e) => setDlForm({ ...dlForm, call_name: e.target.value })} />
                      </>
                    )}
                    <input className="rounded-xl border px-3 py-2" placeholder="Portal URL" value={dlForm.portal_url} onChange={(e) => setDlForm({ ...dlForm, portal_url: e.target.value })} />
                    <input className="rounded-xl border px-3 py-2" placeholder="Fee (e.g. €30)" value={dlForm.fee} onChange={(e) => setDlForm({ ...dlForm, fee: e.target.value })} />
                    <input className="rounded-xl border px-3 py-2" placeholder="Open Date (YYYY-MM-DD)" value={dlForm.open_date} onChange={(e) => setDlForm({ ...dlForm, open_date: e.target.value })} />
                    <input className="rounded-xl border px-3 py-2" placeholder="Close Date (YYYY-MM-DD)" value={dlForm.close_date} onChange={(e) => setDlForm({ ...dlForm, close_date: e.target.value })} />
                    <select className="rounded-xl border px-3 py-2" value={dlForm.status} onChange={(e) => setDlForm({ ...dlForm, status: e.target.value })}>
                      <option value="Open">Open</option>
                      <option value="Upcoming">Upcoming</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      runAction("save-dl", async () => {
                        if (!isSourceAnchorId(dlForm.id)) {
                          const blocker = unanchoredSaveBlocker(sourceCalls, dlForm.university_slug, dlForm.call_name);
                          if (blocker) throw new Error(blocker);
                        }
                        const payload = buildOverridePayload(dlForm, sourceCalls);
                        const res = await fetch("/api/admin/deadline-overrides", {
                          method: "PUT",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify(payload),
                        });
                        if (!res.ok) {
                          const err = (await res.json().catch(() => null)) as { error?: string } | null;
                          throw new Error(err?.error || "Failed to save call override");
                        }
                        if (dlReanchor && dlReanchor.id !== payload.id) {
                          const del = await fetch(`/api/admin/deadline-overrides?id=${encodeURIComponent(dlReanchor.id)}`, { method: "DELETE" });
                          if (!del.ok) throw new Error("Saved the re-anchored correction, but could not remove the old one");
                        }
                        resetDlForm();
                        await refreshAll();
                        notify("ok", "Saved deadline override.");
                      })
                    }
                    className="luxury-primary-cta min-h-[44px] rounded-full px-5 py-2 text-xs font-bold text-white"
                  >
                    Save Call Override
                  </button>
                </div>

                <div className="luxury-glass-card rounded-3xl p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-[#111827]">Synced Live Calls ({sourceCalls.length})</h3>
                    <input
                      value={dlSearch}
                      onChange={(e) => setDlSearch(e.target.value)}
                      placeholder="Filter calls…"
                      className="rounded-full border px-3 py-1.5 text-xs"
                    />
                  </div>
                  <div className="max-h-[420px] overflow-y-auto divide-y text-xs">
                    {sortedCalls.map((c) => (
                      <div key={c.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#111827]">{c.university_name || c.university_slug} · {c.call_name}</p>
                          <p className="text-[#4B5563]">{c.open_date || "TBA"} → {c.close_date || "TBA"} · Fee: {c.fee || "Free"}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="rounded-full bg-[#FAF9F6] border px-2.5 py-0.5 text-[10px] font-bold uppercase">
                            {callStatus(c)}
                          </span>
                          <button
                            type="button"
                            onClick={() => correctRound(c)}
                            className="rounded-full border border-[#111827]/20 px-2.5 py-0.5 text-[10px] font-bold hover:bg-[#FAF9F6]"
                            data-testid="correct-round"
                          >
                            Correct this round
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="luxury-glass-card rounded-3xl p-6 space-y-3" data-testid="saved-corrections">
                  <h3 className="text-sm font-extrabold text-[#111827]">Saved Corrections ({overrideStatuses.length})</h3>
                  {overrideStatuses.length === 0 ? (
                    <p className="text-xs text-[#4B5563]">No deadline corrections are saved.</p>
                  ) : (
                    <div className="divide-y text-xs">
                      {overrideStatuses.map(({ ov, resolution }) => {
                        const target = resolution.kind === "applied" ? sourceCalls.find((c) => c.id === resolution.targetId) : undefined;
                        const unresolved = resolution.kind === "detached" || resolution.kind === "ambiguous" || resolution.kind === "invalid";
                        const label =
                          resolution.kind === "applied" ? (ov.hidden ? "Hides round" : "Applied") : resolution.kind === "new" ? (ov.hidden ? "No effect" : "New round") : resolution.kind === "detached" ? "Detached" : resolution.kind === "ambiguous" ? "Needs a round" : "Invalid";
                        return (
                          <div key={ov.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5" data-override-status={resolution.kind}>
                            <div className="min-w-0">
                              <p className="font-bold text-[#111827]">
                                {target?.university_name || ov.university_slug} · {ov.call_name}
                                {isSourceAnchorId(ov.id) ? <span className="ml-1 font-semibold text-[#4B5563]">(anchored)</span> : null}
                              </p>
                              <p className="text-[#4B5563]">{ov.open_date || "TBA"} → {ov.close_date || "TBA"}{ov.fee ? ` · Fee: ${ov.fee}` : ""}</p>
                              {unresolved && <p className="mt-0.5 text-[#92400E]">Not shown publicly. {"reason" in resolution ? resolution.reason : ""}</p>}
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${unresolved ? "border-amber-300 bg-amber-50 text-[#92400E]" : "bg-[#FAF9F6]"}`}>{label}</span>
                              {unresolved && (
                                <button
                                  type="button"
                                  className="rounded-full border border-[#111827]/20 px-2.5 py-0.5 text-[10px] font-bold"
                                  onClick={() => {
                                    resetDlForm();
                                    setDlReanchor(ov);
                                    notify("ok", "Now choose the current round with “Correct this round”.");
                                  }}
                                >
                                  Re-anchor
                                </button>
                              )}
                              <button
                                type="button"
                                className="rounded-full border border-[#111827]/20 px-2.5 py-0.5 text-[10px] font-bold"
                                onClick={() =>
                                  runAction(`del-${ov.id}`, async () => {
                                    const res = await fetch(`/api/admin/deadline-overrides?id=${encodeURIComponent(ov.id)}`, { method: "DELETE" });
                                    if (!res.ok) throw new Error("Failed to remove the correction");
                                    await refreshAll();
                                    notify("ok", "Removed the correction.");
                                  })
                                }
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 5. BLOG & EDITORIAL CMS */}
            {activeMod === "blog" && (
              <div className="space-y-6">
                <div className="luxury-glass-card rounded-3xl p-6 space-y-4">
                  <h2 className="text-lg font-extrabold text-[#111827]">Create / Edit Blog Article</h2>
                  <div className="grid gap-3 sm:grid-cols-2 text-xs">
                    <input className="rounded-xl border px-3 py-2" placeholder="Slug (e.g. dsu-2027-guide)" value={blogForm.slug} onChange={(e) => setBlogForm({ ...blogForm, slug: e.target.value })} />
                    <input className="rounded-xl border px-3 py-2" placeholder="Title" value={blogForm.title} onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })} />
                    <input className="rounded-xl border px-3 py-2" placeholder="Category" value={blogForm.category} onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })} />
                    <input className="rounded-xl border px-3 py-2" placeholder="Cover Image URL" value={blogForm.cover_image} onChange={(e) => setBlogForm({ ...blogForm, cover_image: e.target.value })} />
                    <textarea rows={2} className="rounded-xl border px-3 py-2 sm:col-span-2" placeholder="Summary" value={blogForm.summary} onChange={(e) => setBlogForm({ ...blogForm, summary: e.target.value })} />
                    <textarea rows={5} className="rounded-xl border px-3 py-2 sm:col-span-2 font-mono" placeholder="Article Markdown Body" value={blogForm.body_markdown} onChange={(e) => setBlogForm({ ...blogForm, body_markdown: e.target.value })} />
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
                    <label className="inline-flex items-center gap-2">
                      <input type="checkbox" checked={blogForm.is_published} onChange={(e) => setBlogForm({ ...blogForm, is_published: e.target.checked })} />
                      <span>Published</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        runAction("save-blog", async () => {
                          const res = await fetch("/api/admin/blog-posts", {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(blogForm),
                          });
                          if (!res.ok) throw new Error("Failed to save blog post");
                          await refreshAll();
                          notify("ok", `Saved article "${blogForm.title}"`);
                        })
                      }
                      className="luxury-primary-cta min-h-[44px] rounded-full px-6 py-2 text-xs font-bold text-white"
                    >
                      Save Article
                    </button>
                  </div>
                </div>

                <div className="luxury-glass-card rounded-3xl p-6 space-y-3">
                  <h3 className="text-sm font-extrabold text-[#111827]">Custom CMS Articles ({snapshot.blogPosts.length})</h3>
                  {snapshot.blogPosts.length === 0 ? (
                    <p className="text-xs text-[#4B5563]">No custom CMS articles yet. Use the form above to publish one.</p>
                  ) : (
                    <div className="divide-y text-xs">
                      {snapshot.blogPosts.map((p) => (
                        <div key={p.slug} className="py-3 flex items-center justify-between gap-2">
                          <div>
                            <p className="font-bold text-[#111827]">{p.title}</p>
                            <p className="text-[#4B5563]">/blog/{p.slug} · {p.category} · {p.is_published ? "Published" : "Draft"}</p>
                          </div>
                          <div className="flex gap-2">
                            <button type="button" onClick={() => setBlogForm(p)} className="rounded-full border px-3 py-1 font-bold">Edit</button>
                            <button
                              type="button"
                              onClick={() =>
                                runAction("del-blog", async () => {
                                  await fetch(`/api/admin/blog-posts?slug=${encodeURIComponent(p.slug)}`, { method: "DELETE" });
                                  await refreshAll();
                                  notify("ok", `Deleted ${p.slug}`);
                                })
                              }
                              className="rounded-full border px-3 py-1 font-bold text-red-600"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 6. CENT-S SEAT TRACKER & WHATSAPP ALERTS */}
            {activeMod === "cents" && (
              <div className="luxury-glass-card rounded-3xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#111827]">CEnT-S WhatsApp Subscribers</h2>
                    <p className="text-xs text-[#4B5563]">All alerts dispatch in English-only with strict Europe/Rome live seat validation.</p>
                  </div>
                  <input
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                    placeholder="Search phone or name…"
                    className="rounded-full border px-3.5 py-1.5 text-xs"
                  />
                </div>
                <div className="max-h-[460px] overflow-y-auto divide-y text-xs">
                  {(subscribersQuery.data?.subscribers || [])
                    .filter((s: any) =>
                      !subSearch.trim() ||
                      String(s.phone || "").includes(subSearch) ||
                      String(s.full_name || "").toLowerCase().includes(subSearch.toLowerCase())
                    )
                    .map((s: any) => (
                      <div key={s.phone} className="py-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#111827]">{s.full_name || "Student"} · {s.phone}</p>
                          <p className="text-[#4B5563]">Status: {s.active ? "Active" : "Paused"} · {s.email || "No email"}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              runAction("sub-toggle", async () => {
                                await fetch("/api/admin/subscribers", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ action: s.active ? "pause" : "resume", phone: s.phone }),
                                });
                                await refreshAll();
                              })
                            }
                            className="rounded-full border px-3 py-1 font-bold"
                          >
                            {s.active ? "Pause" : "Resume"}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              runAction("sub-del", async () => {
                                await fetch("/api/admin/subscribers", {
                                  method: "POST",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ action: "remove", phone: s.phone }),
                                });
                                await refreshAll();
                              })
                            }
                            className="rounded-full border px-3 py-1 font-bold text-red-600"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* 7. CONSULTATIONS, VISITORS & STUDENT PORTAL */}
            {activeMod === "operations" && (
              <div className="space-y-6">
                <AdminReviewModeration />
                <div className="luxury-glass-card rounded-3xl p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-[#111827]">Registered Students ({students.length})</h2>
                    <button
                      type="button"
                      onClick={() => {
                        const rows = [
                          ["Name", "Email", "Phone", "Degree", "Status"].join(","),
                          ...students.map((st) => [st.name, st.email, st.phone, st.degreeLevel, st.status].join(",")),
                        ].join("\n");
                        const blob = new Blob([rows], { type: "text/csv" });
                        const a = document.createElement("a");
                        a.href = URL.createObjectURL(blob);
                        a.download = "students-export.csv";
                        a.click();
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export CSV</span>
                    </button>
                  </div>
                  <div className="max-h-[300px] overflow-y-auto divide-y text-xs">
                    {students.map((st) => (
                      <div key={st.id} className="py-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#111827]">{st.name} · {st.degreeLevel}</p>
                          <p className="text-[#4B5563]">{st.email} · {st.phone}</p>
                        </div>
                        <span className="rounded-full bg-[#10B981]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#047857]">
                          {st.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
                <VisitorReport
                  title="Live Visitor & Traffic Analytics"
                  description="Privacy-friendly aggregate route analytics from D1."
                />
              </div>
            )}

            {/* 8. GLOBAL SITE SETTINGS */}
            {activeMod === "settings" && (
              <div className="luxury-glass-card rounded-3xl p-6 space-y-4">
                <h2 className="text-lg font-extrabold text-[#111827]">Global Branding, Announcement Bar &amp; SEO</h2>
                <div className="grid gap-3 sm:grid-cols-2 text-xs">
                  <label className="font-semibold">
                    Agency Name
                    <input className="mt-1 w-full rounded-xl border px-3 py-2" value={settingsForm.branding.agencyName} onChange={(e) => setSettingsForm({ ...settingsForm, branding: { ...settingsForm.branding, agencyName: e.target.value } })} />
                  </label>
                  <label className="font-semibold">
                    WhatsApp Helpline
                    <input className="mt-1 w-full rounded-xl border px-3 py-2" value={settingsForm.branding.whatsappNumber} onChange={(e) => setSettingsForm({ ...settingsForm, branding: { ...settingsForm.branding, whatsappNumber: e.target.value } })} />
                  </label>
                  <label className="font-semibold">
                    Support Email
                    <input className="mt-1 w-full rounded-xl border px-3 py-2" value={settingsForm.branding.supportEmail} onChange={(e) => setSettingsForm({ ...settingsForm, branding: { ...settingsForm.branding, supportEmail: e.target.value } })} />
                  </label>
                  <label className="font-semibold">
                    Community URL
                    <input className="mt-1 w-full rounded-xl border px-3 py-2" value={settingsForm.communityUrl} onChange={(e) => setSettingsForm({ ...settingsForm, communityUrl: e.target.value })} />
                  </label>
                  <label className="font-semibold sm:col-span-2">
                    Top Announcement Banner Text
                    <input className="mt-1 w-full rounded-xl border px-3 py-2" value={settingsForm.announcementBar.message} onChange={(e) => setSettingsForm({ ...settingsForm, announcementBar: { ...settingsForm.announcementBar, message: e.target.value } })} />
                  </label>
                  <label className="font-semibold sm:col-span-2">
                    Global SEO Title
                    <input className="mt-1 w-full rounded-xl border px-3 py-2" value={settingsForm.seoTitle} onChange={(e) => setSettingsForm({ ...settingsForm, seoTitle: e.target.value })} />
                  </label>
                </div>

                <div className="flex flex-wrap gap-5 text-xs font-bold">
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={settingsForm.announcementBar.enabled} onChange={(e) => setSettingsForm({ ...settingsForm, announcementBar: { ...settingsForm.announcementBar, enabled: e.target.checked } })} />
                    <span>Show Announcement Bar</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input type="checkbox" checked={settingsForm.showPublicVisitorCounter} onChange={(e) => setSettingsForm({ ...settingsForm, showPublicVisitorCounter: e.target.checked })} />
                    <span>Show Visitor Counter</span>
                  </label>
                </div>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() =>
                    runAction("save-settings", async () => {
                      const res = await fetch("/api/admin/site-settings", {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(settingsForm),
                      });
                      if (!res.ok) throw new Error("Failed to save global settings");
                      await refreshAll();
                      notify("ok", "Saved global site settings to D1.");
                    })
                  }
                  className="luxury-primary-cta min-h-[44px] rounded-full px-6 py-2.5 text-xs font-bold text-white"
                >
                  Save Global Settings
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
