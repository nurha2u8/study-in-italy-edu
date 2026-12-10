import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink, Clock } from "@/components/Icons";
import { BookmarkButton } from "@/components/engagement";
import { useBookmarkedUniversities } from "@/hooks/useBookmarkedUniversities";
import { bySlug } from "@/data/universities";
import {
  callAnchorId,
  classifyDeadline,
  deadlineCountdown,
  decodeHtmlEntities,
  formatDeadlineDate,
  getCallStatusDetail,
  parseFee,
  resolveCanonicalUniversitySlug,
  STATUS_LABEL,
  type CallRow,
  type CallStatus,
  type DeadlineStatus,
} from "@/lib/deadlines";

const statusClasses: Record<CallStatus, string> = {
  open: "border-emerald-500/30 bg-emerald-500/5 text-emerald-600",
  soon: "border-amber-500/30 bg-amber-500/5 text-amber-600",
  upcoming: "border-sky-500/30 bg-sky-500/5 text-sky-600",
  tba: "border-slate-400/30 bg-slate-500/5 text-slate-600",
  closed: "border-slate-500/30 bg-slate-500/5 text-slate-500",
};

export function StatusBadge({ status }: { status: CallStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${statusClasses[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

const DEADLINE_BADGE: Record<DeadlineStatus, { label: string; cls: string }> = {
  open: { label: "Opened", cls: "border-emerald-500/30 bg-emerald-500/5 text-emerald-700" },
  closing_soon: { label: "Closing Soon", cls: "border-amber-500/30 bg-amber-500/5 text-amber-700 font-semibold" },
  upcoming: { label: "Opening Soon", cls: "border-sky-500/30 bg-sky-500/5 text-sky-700" },
  closed: { label: "Ended", cls: "border-slate-500/30 bg-slate-500/5 text-slate-600" },
  rolling: { label: "Rolling admission", cls: "border-slate-400/30 bg-slate-500/5 text-slate-600" },
  tba: { label: "TBA", cls: "border-slate-400/30 bg-slate-500/5 text-slate-600" },
};

export function DeadlineStatusBadge({ status }: { status: DeadlineStatus }) {
  const badge = DEADLINE_BADGE[status];
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${badge.cls}`}>
      {badge.label}
    </span>
  );
}

function safeExternalUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export function CallCard({ call, showUni = true, now: externalNow }: { call: CallRow; showUni?: boolean; now?: Date }) {
  const [localNow, setLocalNow] = useState(() => externalNow ?? new Date());
  useEffect(() => {
    if (externalNow) return;
    const timer = window.setInterval(() => setLocalNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, [externalNow]);

  const now = externalNow ?? localNow;
  const detail = getCallStatusDetail(call, now);
  const category = classifyDeadline(call, now);
  const university = bySlug(resolveCanonicalUniversitySlug(call.university_slug));
  const { isBookmarked, toggleBookmark } = useBookmarkedUniversities();
  const { label: feeLabel } = parseFee(call.fee);
  const universityTitle = decodeHtmlEntities(call.university_name || university?.name || call.university_slug);
  const portal = safeExternalUrl(call.portal_url);
  const source = safeExternalUrl(call.source_url);
  const tutorial = safeExternalUrl(call.tutorial_url);
  const provenance =
    call.verified === false
      ? "Unverified published call · verify with university"
      : source
        ? "Published source available"
        : "Published call · source not linked";
  const certificate = decodeHtmlEntities(call.certificate || university?.english || "");
  const remaining = detail.daysToDeadline;
  const closeCountdown = category === "closing_soon" ? deadlineCountdown(call.close_date, now, "close") : null;
  const openCountdown = category === "opening_soon" ? deadlineCountdown(call.open_date, now, "open") : null;

  const accentColor =
    category === "closing_soon" ? "amber" : category === "open" ? "emerald" : category === "opening_soon" ? "sky" : "slate";
  const accentText =
    category === "closing_soon"
      ? "text-amber-600"
      : category === "open"
        ? "text-emerald-600"
        : category === "opening_soon"
          ? "text-sky-600"
          : "text-slate-500";
  const accentBg =
    category === "closing_soon" ? "bg-amber-500/5" : category === "open" ? "bg-emerald-500/5" : category === "opening_soon" ? "bg-sky-500/5" : "bg-slate-500/5";

  return (
    <article
      id={callAnchorId(call.id)}
      className={`group relative h-full scroll-mt-24 rounded-3xl border border-slate-200/60 bg-white shadow-sm transition-all duration-300 motion-safe:hover:-translate-y-1 motion-safe:hover:shadow-xl motion-safe:hover:border-amber-200 ${
        category === "closing_soon"
          ? "border-amber-200/80"
          : category === "closed"
            ? "border-slate-200 opacity-70 grayscale-[15%]"
            : "border-slate-200"
      }`}
    >
      {/* Top edge accent */}
      <div className={`absolute top-0 left-0 right-0 h-0.5 rounded-t-3xl ${accentText} group-hover:opacity-100 transition-opacity duration-300`} />

      <div className="flex items-start justify-between gap-3 p-5 pt-4">
        <div className="min-w-0 flex-1">
          {showUni &&
            (university ? (
              <Link
                to="/universities/$slug"
                params={{ slug: university.slug }}
                className="font-display text-sm font-bold leading-snug text-slate-900 transition-colors hover:text-[#D96B27] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#D96B27]"
              >
                {universityTitle}
              </Link>
            ) : (
              <div>
                <h3 className="font-display text-sm font-bold leading-snug text-slate-900">{universityTitle}</h3>
                <span className="mt-0.5 inline-block text-[10px] font-medium text-slate-500">
                  Directory dossier not yet published
                </span>
              </div>
            ))}
          <p className={`${showUni ? "mt-1 text-xs" : "text-base"} font-medium leading-relaxed text-slate-600`}>
            {decodeHtmlEntities(call.call_name)}
            {university ? ` · ${university.city}` : ""}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <DeadlineStatusBadge status={detail.deadline} />
          {university && (
            <BookmarkButton
              compact
              active={isBookmarked(university.slug)}
              onToggle={() => toggleBookmark(university.slug)}
              universityName={university.name}
              className="min-h-[36px] px-2.5 py-1"
            />
          )}
        </div>
      </div>

      <div className="px-5 mt-4 flex flex-wrap gap-2 text-xs">
        <span className={`rounded-md bg-slate-50 px-2.5 py-1 font-medium text-slate-600`}>
          {decodeHtmlEntities(call.level || "All study levels")}
        </span>
        <span className={`rounded-md bg-cyan-50 px-2.5 py-1 font-medium text-cyan-900 ${accentText}`}>{feeLabel}</span>
        {certificate && <span className="rounded-md bg-slate-50 px-2.5 py-1 text-slate-600">{certificate}</span>}
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 px-5 pb-3">
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Opens</dt>
          <dd className="mt-1 text-sm font-semibold text-slate-800">{formatDeadlineDate(call.open_date)}</dd>
        </div>
        <div>
          <dt className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Closes</dt>
          <dd className="mt-1 text-sm font-semibold text-slate-800">{formatDeadlineDate(call.close_date)}</dd>
        </div>
      </dl>

      {category === "closing_soon" && closeCountdown?.available && !closeCountdown.expired && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-amber-700" />
            {remaining === 0 ? "Closes today" : `${remaining} ${remaining === 1 ? "day" : "days"} left`}
          </span>
          <span className="tabular-nums text-amber-950">
            {closeCountdown.days}d · {String(closeCountdown.hours).padStart(2, "0")}h · {String(closeCountdown.minutes).padStart(2, "0")}m
          </span>
        </div>
      )}

      {category === "opening_soon" && openCountdown?.available && !openCountdown.expired && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-semibold text-sky-900">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-sky-700" />
            Opens in
          </span>
          <span className="tabular-nums">
            {openCountdown.days}d · {String(openCountdown.hours).padStart(2, "0")}h · {String(openCountdown.minutes).padStart(2, "0")}m
          </span>
        </div>
      )}

      {call.notes && <p className="mt-4 px-5 text-xs leading-relaxed text-slate-600">{decodeHtmlEntities(call.notes)}</p>}

      <div className="mt-auto pt-5 px-5">
        <p className="text-[11px] leading-relaxed text-slate-500">
          {provenance}
          {call.checked_on ? ` · checked ${formatDeadlineDate(call.checked_on)}` : ""}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {portal && (
            <a
              href={portal}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-slate-950 px-4 py-1.5 text-xs font-semibold text-white transition-all hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600"
            >
              Application portal
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {source && (
            <a
              href={source}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-cyan-800 underline-offset-4 hover:underline transition-colors"
            >
              View source
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
          {tutorial && (
            <a
              href={tutorial}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-1.5 text-xs font-semibold text-slate-700 underline-offset-4 hover:underline transition-colors"
            >
              Application guide
              <ArrowRight className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
