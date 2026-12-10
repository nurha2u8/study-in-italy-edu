import { queryOptions } from "@tanstack/react-query";

export const ANALYTICS_TIMEZONE = "Asia/Dhaka";
export const VISIT_ENDPOINT = "/api/analytics/visit";
export const SUMMARY_ENDPOINT = "/api/analytics/summary";

const BDT_OFFSET_MS = 6 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface VisitorTotals {
  uniqueVisitors: number;
  pageViews: number;
}

export interface VisitorDay extends VisitorTotals {
  date: string;
}

export interface VisitorTopPage {
  path: string;
  views: number;
}

export interface VisitorSummary {
  timezone: typeof ANALYTICS_TIMEZONE;
  generatedAt: string;
  today: VisitorDay;
  yesterday: VisitorDay;
  last7Days: VisitorTotals;
  last30Days: VisitorTotals;
  allTime: VisitorTotals & { trackingSince: string | null };
  dailyHistory: VisitorDay[];
  topPagesToday: VisitorTopPage[];
  topPagesAllTime: VisitorTopPage[];
}

export function dhakaDate(nowMs: number): string {
  return new Date(nowMs + BDT_OFFSET_MS).toISOString().slice(0, 10);
}

export function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

export async function fetchVisitorSummary(): Promise<VisitorSummary> {
  const res = await fetch(SUMMARY_ENDPOINT, { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Visitor summary request failed (${res.status})`);
  }
  return (await res.json()) as VisitorSummary;
}

export const visitorSummaryQuery = queryOptions({
  queryKey: ["visitor-analytics-summary"],
  queryFn: fetchVisitorSummary,
  staleTime: 60_000,
});

function referrerHost(): string {
  if (typeof document === "undefined" || !document.referrer) return "";
  try {
    return new URL(document.referrer).host;
  } catch {
    return "";
  }
}

export function trackPageView(path: string): void {
  void fetch(VISIT_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ path, referrer: referrerHost() }),
    keepalive: true,
  }).catch(() => undefined);
}
