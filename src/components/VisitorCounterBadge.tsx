import { useQuery } from "@tanstack/react-query";
import { visitorSummaryQuery } from "@/lib/analytics-store";

const formatCount = (value: number) => value.toLocaleString("en-US");

export function VisitorCounterBadge({ enabled }: { enabled: boolean }) {
  const { data } = useQuery({
    ...visitorSummaryQuery,
    enabled: enabled && typeof window !== "undefined",
  });

  if (!enabled || !data) return null;

  return (
    <p
      className="inline-flex items-center gap-1.5 rounded-full border border-stone-700 px-2.5 py-0.5 text-[11px] text-stone-400 tabular-nums"
      title="Unique visitors are counted once per day (Asia/Dhaka time)"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
      <span>
        Today: {formatCount(data.today.uniqueVisitors)} visitors • Total: {formatCount(data.allTime.uniqueVisitors)} visitors
      </span>
    </p>
  );
}
