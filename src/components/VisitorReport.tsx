import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Eye, RotateCcw } from "@/components/Icons";
import {
  visitorSummaryQuery,
  type VisitorDay,
  type VisitorTopPage,
  type VisitorTotals,
} from "@/lib/analytics-store";

const formatCount = (value: number) => value.toLocaleString("en-US");

function formatDay(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function SummaryCard({
  label,
  totals,
  note,
  accent,
}: {
  label: string;
  totals: VisitorTotals;
  note: string;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-border/80 bg-background/80 p-4 shadow-2xs">
      <p className={`text-[10px] font-black uppercase tracking-wider ${accent}`}>{label}</p>
      <p className="mt-1 text-2xl font-black text-foreground tabular-nums">{formatCount(totals.uniqueVisitors)}</p>
      <p className="text-[11px] text-muted-foreground font-semibold mt-0.5">
        unique visitors · {formatCount(totals.pageViews)} page views
      </p>
      <p className="text-[10px] text-muted-foreground mt-1">{note}</p>
    </div>
  );
}

function TopPagesList({ title, pages }: { title: string; pages: VisitorTopPage[] }) {
  return (
    <div className="rounded-2xl border border-border/80 bg-background/80 p-4">
      <p className="text-xs font-extrabold text-foreground">{title}</p>
      {pages.length === 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">No visits recorded yet.</p>
      ) : (
        <ol className="mt-3 space-y-2">
          {pages.map((page, index) => (
            <li key={page.path} className="flex items-center justify-between gap-3 text-xs">
              <span className="flex min-w-0 items-center gap-2">
                <span className="w-5 shrink-0 text-right font-mono text-muted-foreground tabular-nums">{index + 1}.</span>
                <span className="truncate font-mono text-foreground">{page.path}</span>
              </span>
              <span className="shrink-0 font-bold tabular-nums text-foreground">{formatCount(page.views)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function DailyVisitorsTable({ days }: { days: VisitorDay[] }) {
  const peak = Math.max(1, ...days.map((day) => day.uniqueVisitors));
  return (
    <div className="rounded-2xl border border-border/80 bg-background/80 overflow-hidden">
      <div className="max-h-[420px] overflow-y-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-card text-muted-foreground">
            <tr className="text-left">
              <th className="px-4 py-2 font-bold">Date (Dhaka)</th>
              <th className="px-4 py-2 font-bold text-right">Unique</th>
              <th className="px-4 py-2 font-bold text-right">Page views</th>
              <th className="px-4 py-2 font-bold w-[40%]">Visitors</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => (
              <tr key={day.date} className="border-t border-border/60">
                <td className="px-4 py-2 whitespace-nowrap text-foreground">{formatDay(day.date)}</td>
                <td className="px-4 py-2 text-right font-bold tabular-nums text-foreground">{formatCount(day.uniqueVisitors)}</td>
                <td className="px-4 py-2 text-right tabular-nums text-muted-foreground">{formatCount(day.pageViews)}</td>
                <td className="px-4 py-2">
                  <div className="h-2.5 w-full rounded-full bg-muted">
                    <div
                      className="h-2.5 rounded-full bg-primary"
                      style={{ width: `${Math.round((day.uniqueVisitors / peak) * 100)}%` }}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function VisitorReport({ title, description }: { title: string; description: ReactNode }) {
  const { data, error, isFetching, isPending, refetch } = useQuery({
    ...visitorSummaryQuery,
    staleTime: 0,
  });

  return (
    <div className="space-y-6">
      <div className="bg-card border border-border rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold text-foreground flex items-center gap-2">
            <Eye className="w-5 h-5 text-primary shrink-0" />
            {title}
          </h2>
          <div className="text-xs text-muted-foreground mt-1">{description}</div>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="min-h-[40px] px-4 py-2 rounded-xl border border-border text-xs font-bold text-foreground hover:bg-muted disabled:opacity-60 inline-flex items-center gap-1.5 shrink-0"
        >
          <RotateCcw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
          {isFetching ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {isPending && !data && (
        <div className="bg-card border border-border rounded-2xl p-6 text-xs text-muted-foreground">Loading visitor analytics...</div>
      )}

      {error && !data && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-700 flex items-center justify-between gap-3">
          <span>Could not load visitor analytics. {error instanceof Error ? error.message : ""}</span>
          <button type="button" onClick={() => refetch()} className="underline">
            Retry
          </button>
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
            <SummaryCard label="Today's Visitors" totals={data.today} note={`${data.today.date} (Dhaka)`} accent="text-emerald-700" />
            <SummaryCard label="Yesterday" totals={data.yesterday} note={data.yesterday.date} accent="text-blue-700" />
            <SummaryCard label="Last 7 Days" totals={data.last7Days} note="Includes today" accent="text-amber-700" />
            <SummaryCard label="Last 30 Days" totals={data.last30Days} note="Includes today" accent="text-purple-700" />
            <SummaryCard
              label="All-Time Visitors"
              totals={data.allTime}
              note={data.allTime.trackingSince ? `Tracking since ${formatDay(data.allTime.trackingSince)}` : "No visits yet"}
              accent="text-stone-700"
            />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-7 space-y-3 min-w-0">
              <div>
                <h3 className="text-sm font-extrabold text-foreground">Past Daily Visitors (last 30 days)</h3>
                <p className="text-[11px] text-muted-foreground">
                  Unique visitors count each person once per day. A person who returns on another day is counted again.
                </p>
              </div>
              <DailyVisitorsTable days={data.dailyHistory} />
            </div>

            <div className="xl:col-span-5 space-y-3 min-w-0">
              <h3 className="text-sm font-extrabold text-foreground">Top Visited Pages</h3>
              <TopPagesList title="Today" pages={data.topPagesToday} />
              <TopPagesList title="All time" pages={data.topPagesAllTime} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
