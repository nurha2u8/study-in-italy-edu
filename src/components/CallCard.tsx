import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink, Clock } from "@/components/Icons";
import { BookmarkButton } from "@/components/engagement";
import { useBookmarkedUniversities } from "@/hooks/useBookmarkedUniversities";
import { bySlug } from "@/data/universities";
import {
  callAnchorId,
  classifyDeadline,
  daysLeftLabel,
  decodeHtmlEntities,
  formatDeadlineDate,
  getCallStatusDetail,
  isRomeEndOfDay,
  opensInLabel,
  parseFee,
  resolveCanonicalUniversitySlug,
  STATUS_LABEL,
  type CallRow,
  type CallStatus,
  type DeadlineCategory,
  type DeadlineStatus,
} from "@/lib/deadlines";

/** Status colours: token foreground/soft pairs (all ≥ 4.5:1), never colour alone. */
const TONE = {
  soon: { pill: "border-[var(--status-warning-border)] bg-[var(--status-soon-soft)] text-[var(--warning)]", dot: "bg-[var(--status-soon)]" },
  open: { pill: "border-[var(--status-success-border)] bg-[var(--status-open-soft)] text-[var(--success)]", dot: "bg-[var(--status-open)]" },
  info: { pill: "border-[#BFDBFE] bg-[var(--info-soft)] text-[var(--info)]", dot: "bg-[var(--info)]" },
  muted: { pill: "border-[var(--border-strong)] bg-[var(--status-closed-soft)] text-[var(--muted-foreground)]", dot: "bg-[var(--status-closed)]" },
} as const;

const CALL_STATUS_TONE: Record<CallStatus, keyof typeof TONE> = {
  open: "open",
  soon: "soon",
  upcoming: "info",
  tba: "muted",
  closed: "muted",
};

export function StatusBadge({ status }: { status: CallStatus }) {
  const tone = TONE[CALL_STATUS_TONE[status]];
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${tone.pill}`}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {STATUS_LABEL[status]}
    </span>
  );
}

const DEADLINE_BADGE: Record<DeadlineStatus, { label: string; tone: keyof typeof TONE }> = {
  open: { label: "Opened", tone: "open" },
  closing_soon: { label: "Closing Soon", tone: "soon" },
  upcoming: { label: "Opening Soon", tone: "info" },
  closed: { label: "Ended", tone: "muted" },
  rolling: { label: "Rolling admission", tone: "muted" },
  tba: { label: "TBA", tone: "muted" },
};

export function DeadlineStatusBadge({ status }: { status: DeadlineStatus }) {
  const badge = DEADLINE_BADGE[status];
  const tone = TONE[badge.tone];
  return (
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${tone.pill}`}>
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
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

/** The one date that decides what a student does next, shown like a listing's price. */
function keyDate(call: CallRow, category: DeadlineCategory): { label: string; value: string } {
  if (category === "opening_soon") return { label: "Opens", value: formatDeadlineDate(call.open_date) };
  if (category === "closed") return { label: "Closed", value: formatDeadlineDate(call.close_date) };
  if (category === "tba" && !call.close_date) return { label: "Closes", value: "To be announced" };
  return { label: "Closes", value: formatDeadlineDate(call.close_date) };
}

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]";

/** The resting card classes used everywhere except /deadlines (unchanged). */
const FLAT_CARD =
  "transition-[box-shadow,border-color,transform] duration-200 motion-safe:hover:-translate-y-0.5 hover:shadow-soft";

export function CallCard({
  call,
  showUni = true,
  now: externalNow,
  dimensional = false,
}: {
  call: CallRow;
  showUni?: boolean;
  now?: Date;
  /** T23: the layered 3D card treatment used on /deadlines (styles in src/styles.css, pointer depth in deadline-card-tilt.ts). */
  dimensional?: boolean;
}) {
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
  const decisive = keyDate(call, category);
  const ended = category === "closed";

  // Day figures come only from the canonical daysLeft(); the exact cut-off is stated, not re-counted.
  const timing =
    category === "closing_soon"
      ? daysLeftLabel(detail.daysToDeadline)
      : category === "opening_soon"
        ? opensInLabel(call.open_date, now)
        : null;
  const timingTone = category === "closing_soon" ? TONE.soon : TONE.info;
  const cutoff =
    category === "closing_soon" && isRomeEndOfDay(call.close_date) ? "until 23:59 Rome time" : null;

  return (
    <article
      id={callAnchorId(call.id)}
      data-status={category}
      className={
        dimensional
          ? "deadline-card deadline-card--3d group relative flex h-full scroll-mt-28 flex-col rounded-2xl p-5"
          : `deadline-card group relative flex h-full scroll-mt-28 flex-col rounded-2xl border bg-[var(--surface)] p-5 ${FLAT_CARD} ${
              category === "closing_soon"
                ? "border-[var(--status-warning-border)]"
                : "border-[var(--border-subtle)] hover:border-[var(--border-strong)]"
            }`
      }
    >
      {dimensional && (
        <span aria-hidden="true" className="deadline-card__sheen">
          <span className="deadline-card__glow" />
        </span>
      )}
      <div className="flex items-center justify-between gap-3">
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

      <div className="mt-4 flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          {showUni &&
            (university ? (
              <Link
                to="/universities/$slug"
                params={{ slug: university.slug }}
                className={`font-display text-[15px] font-extrabold leading-snug text-[var(--foreground)] transition-colors hover:text-[var(--primary-text)] ${focusRing}`}
              >
                {universityTitle}
              </Link>
            ) : (
              <p className="font-display text-[15px] font-extrabold leading-snug text-[var(--foreground)]">
                {universityTitle}
                <span className="mt-0.5 block text-[11px] font-medium text-[var(--muted-foreground)]">
                  Directory dossier not yet published
                </span>
              </p>
            ))}
          <p
            className={`${
              showUni ? "mt-1 text-[13px] text-[var(--muted-foreground)]" : "text-[15px] font-bold text-[var(--foreground)]"
            } leading-snug`}
          >
            {decodeHtmlEntities(call.call_name)}
            {university ? <span className="text-[var(--muted-foreground)] font-normal"> · {university.city}</span> : null}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">{decisive.label}</p>
          <p
            className={`mt-0.5 font-display text-[15px] font-extrabold tabular-nums leading-tight ${
              ended ? "text-[var(--muted-foreground)]" : "text-[var(--foreground)]"
            }`}
          >
            {decisive.value}
          </p>
        </div>
      </div>

      {timing && (
        <p
          className={`mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border px-3 py-2 text-xs font-bold ${timingTone.pill}`}
        >
          <Clock aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
          <span>{timing}</span>
          {cutoff && <span className="font-medium opacity-90">· {cutoff}</span>}
        </p>
      )}

      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-[var(--border-subtle)] pt-4">
        <div className="min-w-0">
          <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">
            {decisive.label === "Opens" ? "Closes" : "Opens"}
          </dt>
          <dd className="mt-1 text-[13px] font-semibold tabular-nums text-[var(--foreground)]">
            {formatDeadlineDate(decisive.label === "Opens" ? call.close_date : call.open_date)}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">Fee</dt>
          <dd className="mt-1 text-[13px] font-semibold text-[var(--foreground)] break-words">{feeLabel}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--muted-foreground)]">Level</dt>
          <dd className="mt-1 text-[13px] font-semibold text-[var(--foreground)] break-words">
            {decodeHtmlEntities(call.level || "All study levels")}
          </dd>
        </div>
      </dl>

      {certificate && (
        <p className="mt-3 text-xs text-[var(--muted-foreground)]">
          <span className="font-bold text-[var(--foreground)]">English: </span>
          {certificate}
        </p>
      )}

      {call.notes && (
        <p className="mt-3 text-xs leading-relaxed text-[var(--muted-foreground)]">{decodeHtmlEntities(call.notes)}</p>
      )}

      <div className="mt-auto pt-5">
        <p className="text-[11px] leading-relaxed text-[var(--muted-foreground)]">
          {provenance}
          {call.checked_on ? ` · checked ${formatDeadlineDate(call.checked_on)}` : ""}
        </p>
        {(portal || source || tutorial) && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            {portal && (
              <a
                href={portal}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-xs font-bold transition-colors ${focusRing} ${
                  ended
                    ? "border border-[var(--border-strong)] text-[var(--foreground)] hover:border-[var(--primary)]"
                    : "bg-[var(--foreground)] text-white hover:bg-[var(--primary-hover)]"
                }`}
              >
                Application portal
                <ExternalLink aria-hidden="true" className="h-3 w-3" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
            {source && (
              <a
                href={source}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-10 items-center gap-1.5 text-xs font-bold text-[var(--primary-text)] underline-offset-4 hover:underline ${focusRing}`}
              >
                View source
                <ExternalLink aria-hidden="true" className="h-3 w-3" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
            {tutorial && (
              <a
                href={tutorial}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-10 items-center gap-1.5 text-xs font-bold text-[var(--foreground)] underline-offset-4 hover:underline ${focusRing}`}
              >
                Application guide
                <ArrowRight aria-hidden="true" className="h-3 w-3" />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
