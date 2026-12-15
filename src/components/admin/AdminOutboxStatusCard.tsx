import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

interface OutboxEventSummary {
  id: string;
  event_type: string;
  delivery_status:
    "pending" | "processing" | "sent" | "failed" | "dead_letter" | "quarantined" | "cancelled";
  retry_cycle: number;
  cycle_attempt_count: number;
  accepted_count: number;
  required_count: number;
  attempt_count: number;
  error_code: string | null;
  created_at: string;
  last_attempt_at: string | null;
  next_retry_at: string | null;
  delivered_at: string | null;
}

interface OutboxStatusResponse {
  ok: boolean;
  configured: boolean;
  configStatus?: string;
  counts: {
    pending: number;
    processing: number;
    sent: number;
    failed: number;
    dead_letter: number;
    quarantined: number;
    cancelled: number;
  };
  events: OutboxEventSummary[];
}

export function AdminOutboxStatusCard({
  isConsultant,
  onNotify,
}: {
  isConsultant: boolean;
  onNotify: (type: "ok" | "err", msg: string) => void;
}) {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [dispatching, setDispatching] = useState(false);

  const { data, isLoading, error } = useQuery<OutboxStatusResponse>({
    queryKey: ["admin-notification-outbox"],
    queryFn: async () => {
      const res = await fetch("/api/portal/admin/notifications/outbox");
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      return res.json();
    },
    retry: false,
  });

  const handleDispatch = async () => {
    setDispatching(true);
    try {
      const res = await fetch("/api/portal/admin/notifications/outbox/dispatch", {
        method: "POST",
      });
      const json = (await res.json()) as {
        ok?: boolean;
        sent?: number;
        skipped?: boolean;
        reason?: string;
      };
      if (json.skipped) {
        onNotify("err", `Outbox dispatch skipped: ${json.reason ?? "not configured"}`);
      } else {
        onNotify("ok", `Dispatched outbox batch (${json.sent ?? 0} sent)`);
      }
      await queryClient.invalidateQueries({ queryKey: ["admin-notification-outbox"] });
    } catch {
      onNotify("err", "Failed to dispatch notification outbox.");
    } finally {
      setDispatching(false);
    }
  };

  const handleRetry = async (event: OutboxEventSummary) => {
    const id = event.id;
    setBusyId(id);
    try {
      const res = await fetch(
        `/api/portal/admin/notifications/outbox/${encodeURIComponent(id)}/retry`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reasonCode: "transient_recovery",
            expectedCycle: event.retry_cycle,
            requestId: crypto.randomUUID(),
          }),
        },
      );
      if (res.ok) {
        onNotify("ok", "Outbox event queued for retry.");
        await queryClient.invalidateQueries({ queryKey: ["admin-notification-outbox"] });
      } else {
        onNotify("err", "Unable to requeue notification event.");
      }
    } catch {
      onNotify("err", "Failed to requeue notification event.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Staff WhatsApp Document Alerts (Outbox)
          </h3>
          <p className="text-xs text-slate-500">
            Generic staff alerts via WACRM for uploaded student documents. No document files or PII
            are sent.
          </p>
        </div>
        {!isConsultant && (
          <button
            type="button"
            disabled={dispatching}
            onClick={handleDispatch}
            className="min-h-[38px] rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
          >
            {dispatching ? "Dispatching..." : "Dispatch Pending"}
          </button>
        )}
      </div>

      {isLoading ? (
        <p className="mt-3 text-xs text-slate-500">Loading outbox status...</p>
      ) : error || !data ? (
        <p className="mt-3 text-xs text-amber-700">
          Outbox status unavailable (Supabase notification storage not configured).
        </p>
      ) : (
        <>
          {!data.configured && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              WACRM staff delivery blocked: {data.configStatus ?? "configuration incomplete"}
            </p>
          )}
          <p className="mt-3 text-xs text-slate-500">
            Accepted means provider acceptance, not confirmed WhatsApp delivery. Quarantined:{" "}
            {data.counts.quarantined}; cancelled: {data.counts.cancelled}. Retry records a transient
            recovery reason and starts a new five-attempt cycle.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
            <div className="rounded-xl bg-slate-50 p-2.5 text-xs">
              <div className="text-slate-500">Pending</div>
              <div className="text-base font-bold text-slate-900">{data.counts.pending}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5 text-xs">
              <div className="text-slate-500">Processing</div>
              <div className="text-base font-bold text-slate-900">{data.counts.processing}</div>
            </div>
            <div className="rounded-xl bg-emerald-50 p-2.5 text-xs">
              <div className="text-emerald-700">Accepted</div>
              <div className="text-base font-bold text-emerald-900">{data.counts.sent}</div>
            </div>
            <div className="rounded-xl bg-amber-50 p-2.5 text-xs">
              <div className="text-amber-700">Retrying</div>
              <div className="text-base font-bold text-amber-900">{data.counts.failed}</div>
            </div>
            <div className="rounded-xl bg-rose-50 p-2.5 text-xs">
              <div className="text-rose-700">Dead Letter</div>
              <div className="text-base font-bold text-rose-900">{data.counts.dead_letter}</div>
            </div>
          </div>

          {data.events.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {data.events.slice(0, 8).map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-slate-700">{ev.delivery_status}</span>
                    <span className="text-slate-500">
                      attempts: {ev.attempt_count}; cycle {ev.retry_cycle} ({ev.cycle_attempt_count}
                      /5); accepted {ev.accepted_count}/{ev.required_count}
                    </span>
                    {ev.error_code && (
                      <span className="rounded bg-rose-50 px-1.5 py-0.5 font-mono text-[11px] text-rose-700">
                        {ev.error_code}
                      </span>
                    )}
                  </div>
                  {!isConsultant &&
                    (ev.delivery_status === "failed" || ev.delivery_status === "dead_letter") && (
                      <button
                        type="button"
                        disabled={busyId === ev.id}
                        onClick={() => handleRetry(ev)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {busyId === ev.id ? "Queuing..." : "Retry"}
                      </button>
                    )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
