import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { Heart, Radio, Sparkles } from "lucide-react";
import fallbackCalls from "@/data/calls.json";
import { type CallRow, classifyDeadline, daysLeft, sortCalls } from "@/lib/deadlines";
import { useBookmarkedUniversities } from "@/hooks/useBookmarkedUniversities";

export interface LivePulseStripProps {
  calls?: CallRow[];
  className?: string;
  tone?: "light" | "glass";
}

export function LivePulseStrip({
  calls,
  className = "",
  tone = "light",
}: LivePulseStripProps) {
  const { bookmarks } = useBookmarkedUniversities();

  const stats = useMemo(() => {
    const source = (calls && calls.length > 0 ? calls : (fallbackCalls as CallRow[]));
    const sorted = sortCalls(source);
    let openCount = 0;
    let closingSoonCount = 0;
    let nextCall: CallRow | null = null;
    let nextDays: number | null = null;

    for (const c of sorted) {
      const category = classifyDeadline(c);
      if (category === "open" || category === "closing_soon") {
        openCount += 1;
        if (category === "closing_soon") closingSoonCount += 1;
        const d = daysLeft(c.close_date);
        if (d !== null && d >= 0 && (nextDays === null || d < nextDays)) {
          nextDays = d;
          nextCall = c;
        }
      }
    }

    return {
      openCount,
      closingSoonCount,
      nextUni: nextCall?.university_name || "Italian Calls",
      nextDays,
    };
  }, [calls]);

  const pillBase =
    tone === "glass"
      ? "border-white/25 bg-white/15 text-white backdrop-blur-md hover:bg-white/25"
      : "border-[var(--border-subtle)] bg-[var(--surface)] text-[var(--foreground)] shadow-xs hover:border-[var(--primary)]/40 motion-safe:hover:-translate-y-0.5";

  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
      <Link
        to="/deadlines"
        className={`min-h-[40px] inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${pillBase}`}
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#10B981] opacity-75 motion-reduce:animate-none" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#10B981]" />
        </span>
        <span className="tabular-nums">
          {stats.openCount} Open Calls
          {stats.closingSoonCount > 0 ? ` · ${stats.closingSoonCount} Closing Soon` : ""}
        </span>
      </Link>

      <Link
        to="/cents-seat-tracker"
        className={`min-h-[40px] inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${pillBase}`}
      >
        <Radio className="h-3.5 w-3.5 text-[#D96B27]" />
        <span>CEnT-S @CASA Live</span>
      </Link>


      <Link
        to="/universities"
        className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${pillBase}`}
      >
        <Heart
          className={`h-3.5 w-3.5 ${
            bookmarks.length > 0 ? "fill-[#D96B27] text-[#D96B27]" : "text-slate-400"
          }`}
        />
        <span className="tabular-nums">{bookmarks.length} Saved</span>
      </Link>

      <Link
        to="/scholarships"
        className={`hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all ${pillBase}`}
      >
        <Sparkles className="h-3.5 w-3.5 text-amber-400" />
        <span>Regional DSU Aid</span>
      </Link>
    </div>
  );
}
