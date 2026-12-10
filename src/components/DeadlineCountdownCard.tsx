import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ExternalLink } from "@/components/Icons";
import { bySlug } from "@/data/universities";
import {
  callAnchorId,
  classifyDeadline,
  CLOSING_SOON_DAYS,
  deadlineCountdown,
  deadlineInstant,
  decodeHtmlEntities,
  formatDeadlineDate,
  resolveCanonicalUniversitySlug,
  type CallRow,
} from "@/lib/deadlines";

function TimeUnit({ value, label }: { value: number; label: string }) {
  return (
    <div className="min-w-0 flex-1 rounded-xl border border-cyan-400/30 bg-white px-3 py-4 text-center">
      <span className="block font-display text-3xl font-bold tabular-nums text-black sm:text-4xl">
        {String(value).padStart(2, "0")}
      </span>
      <span className="mt-1 block text-[10px] font-semibold uppercase tracking-widest text-cyan-500/70">{label}</span>
    </div>
  );
}

export function DeadlineCountdownCard({ calls, className = "", hideAllLink = false }: { calls: CallRow[]; className?: string; hideAllLink?: boolean }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const closingCalls = calls
    .filter((call) => classifyDeadline(call, now) === "closing_soon" && deadlineInstant(call.close_date) !== null)
    .sort((a, b) => (deadlineInstant(a.close_date) ?? Infinity) - (deadlineInstant(b.close_date) ?? Infinity));

  const next = closingCalls[0];
  const closingUniversities = new Set(closingCalls.map((c) => resolveCanonicalUniversitySlug(c.university_slug))).size;
  const countdown = deadlineCountdown(next?.close_date, now);
  const university = next ? bySlug(resolveCanonicalUniversitySlug(next.university_slug)) : null;
  const universityName = next ? decodeHtmlEntities(next.university_name || university?.name || next.university_slug) : "";

  let source: string | null = null;
  if (next?.source_url) {
    try {
      const url = new URL(next.source_url);
      if (url.protocol === "https:" || url.protocol === "http:") source = url.href;
    } catch {
      /* No external link for invalid URLs. */
    }
  }

  // Determine accent color based on next call's category
  const category = next ? classifyDeadline(next, now) : "closed";
  const accentColor =
    category === "closing_soon" ? "amber" : category === "open" ? "emerald" : category === "opening_soon" ? "sky" : "slate";

  return (
    <section
      aria-label="Closing soon application deadlines"
      className={`relative overflow-hidden rounded-3xl border border-slate-800 bg-[#0B1623] p-7 text-white text-sm ${className}`}
    >
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl"
        aria-hidden="true"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-400">
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
          Closing within {CLOSING_SOON_DAYS} days
        </div>
        {closingCalls.length > 0 && (
          <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-400 tabular-nums">
            {closingCalls.length} {closingCalls.length === 1 ? "call" : "calls"} · {closingUniversities}{" "}
            {closingUniversities === 1 ? "university" : "universities"}
          </span>
        )}
      </div>

      {next && countdown.available && !countdown.expired ? (
        <div className="relative mb-6">
          {university ? (
            <Link
              to="/universities/$slug"
              params={{ slug: university.slug }}
              className={`font-display text-xl font-bold leading-tight text-white transition-colors hover:text-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300`}
            >
              {universityName}
            </Link>
          ) : (
            <h3 className="font-display text-xl font-bold leading-tight text-white">{universityName}</h3>
          )}
          <p className="mt-2 text-sm leading-relaxed text-slate-300">{decodeHtmlEntities(next.call_name)}</p>

          <div
            className="mt-4 flex gap-3"
            role="timer"
            aria-label={`${countdown.days} days, ${countdown.hours} hours and ${countdown.minutes} minutes remaining`}
            aria-live="off"
          >
            <TimeUnit value={countdown.days} label="Days" />
            <TimeUnit value={countdown.hours} label="Hours" />
            <TimeUnit value={countdown.minutes} label="Minutes" />
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-400">
            Closes {formatDeadlineDate(next.close_date)} (23:59 Europe/Rome). Confirm exact cutoff time on the university portal.
          </p>

          {closingCalls.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {closingCalls.slice(0, 3).map((item) => {
                const label = decodeHtmlEntities(item.university_name || bySlug(item.university_slug)?.name || item.university_slug);
                return hideAllLink ? (
                  <a
                    key={item.id}
                    href={`#${callAnchorId(item.id)}`}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-300/40 hover:bg-white/10 hover:text-white`}
                  >
                    <span className="truncate max-w-[180px]">{label}</span>
                    <span className="text-amber-400">· {formatDeadlineDate(item.close_date)}</span>
                  </a>
                ) : (
                  <Link
                    key={item.id}
                    to="/deadlines"
                    hash={callAnchorId(item.id)}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-300/40 hover:bg-white/10 hover:text-white`}
                  >
                    <span className="truncate max-w-[180px]">{label}</span>
                    <span className="text-amber-400">· {formatDeadlineDate(item.close_date)}</span>
                  </Link>
                );
              })}
            </div>
          )}

          {source && (
            <div className="mt-3 flex items-center gap-3">
              <a
                href={source}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-cyan-300 underline-offset-4 hover:underline`}
              >
                View deadline source
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          )}
        </div>
      ) : (
        <div className="relative">
          <h3 className="font-display text-xl font-bold leading-tight text-white">No calls closing soon</h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            There are no published, dated calls closing within the next 10 days. Browse the full list for open calls, upcoming openings and dates still to be announced.
          </p>
        </div>
      )}

      {!hideAllLink && (
        <Link
          to="/deadlines"
          className="mt-6 inline-flex min-h-11 items-center gap-2 border-t border-white/10 pt-4 text-xs font-semibold text-white transition-colors hover:text-amber-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
        >
          View all deadlines
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </section>
  );
}
