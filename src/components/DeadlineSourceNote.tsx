import type { CallRow } from "@/lib/deadlines";
import {
  DEADLINE_SOURCE_NAME,
  DEADLINE_SOURCE_PAGE,
  describeDeadlineProvenance,
  resolveDeadlineProvenance,
  type DeadlineProvenance,
} from "@/lib/deadline-provenance";
import { AlertCircle, Clock, ExternalLink } from "@/components/Icons";

/**
 * Compact disclosure of where deadline rows come from and how fresh they are. Quiet by default;
 * a warning treatment only when the rows are the saved fallback, the copy is stale or the latest
 * sync failed. The source is an external aggregator and is never presented as official.
 */
export function DeadlineSourceNote({
  provenance,
  calls,
  now,
  className = "",
}: {
  provenance: DeadlineProvenance | null | undefined;
  calls: readonly Pick<CallRow, "id">[] | null | undefined;
  now?: Date;
  className?: string;
}) {
  const resolved = resolveDeadlineProvenance(provenance, calls);
  const summary = describeDeadlineProvenance(resolved, now);
  const warning = summary.tone === "warning";
  const Icon = warning ? AlertCircle : Clock;

  return (
    <div
      role="note"
      aria-label="About this deadline data"
      data-testid="deadline-source-note"
      data-source-mode={resolved?.mode ?? "unknown"}
      data-tone={summary.tone}
      className={`flex items-start gap-2.5 text-xs leading-relaxed ${
        warning
          ? "rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3.5 py-3 text-[var(--foreground)]"
          : "text-[var(--muted-foreground)]"
      } ${className}`}
    >
      <Icon aria-hidden="true" className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${warning ? "text-[var(--warning)]" : ""}`} />
      <div className="min-w-0 space-y-0.5">
        <p>
          <span className="font-bold text-[var(--foreground)]">{summary.modeLabel}.</span> {summary.status}
        </p>
        <p>
          Source:{" "}
          <a
            href={DEADLINE_SOURCE_PAGE}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-semibold text-[var(--foreground)] underline decoration-[var(--border-strong)] underline-offset-2 hover:decoration-[var(--foreground)]"
          >
            {DEADLINE_SOURCE_NAME}
            <ExternalLink aria-hidden="true" className="h-3 w-3" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          , an external deadline aggregator, not official university data. Confirm dates on the university portal.
        </p>
      </div>
    </div>
  );
}
