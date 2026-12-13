import { useCallback, useEffect, useState } from "react";

type Status = "pending" | "approved" | "rejected";

interface Review {
  id: string;
  name: string;
  country: string | null;
  rating: number;
  comment: string;
  created_at: string;
  status: Status;
  moderated_at: string | null;
}

const LABEL: Record<Status, string> = { pending: "Waiting for review", approved: "Published", rejected: "Rejected" };

/** Staff-only list of submitted reviews with approve / reject. Talks to /api/admin/reviews. */
export function AdminReviewModeration() {
  const [status, setStatus] = useState<Status>("pending");
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (s: Status) => {
    setReviews(null);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reviews?status=${s}`, { credentials: "include", cache: "no-store" });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; reviews?: Review[]; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not load reviews.");
        setReviews([]);
        return;
      }
      setReviews(data.reviews ?? []);
    } catch {
      setError("Could not reach the server.");
      setReviews([]);
    }
  }, []);

  useEffect(() => {
    void load(status);
  }, [status, load]);

  async function decide(id: string, decision: "approve" | "reject") {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reviews/${encodeURIComponent(id)}/decision`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not save the decision.");
        return;
      }
      setReviews((rows) => (rows ?? []).filter((r) => r.id !== id));
    } catch {
      setError("Could not reach the server.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section aria-labelledby="review-moderation-heading" className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 space-y-4" data-testid="review-moderation">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="review-moderation-heading" className="text-lg font-extrabold text-[var(--foreground)]">Student reviews</h2>
          <p className="text-sm text-[var(--muted-foreground)]">Only approved reviews appear on the public Reviews page.</p>
        </div>
        <div role="group" aria-label="Review status" className="flex flex-wrap gap-1.5">
          {(Object.keys(LABEL) as Status[]).map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={status === s}
              onClick={() => setStatus(s)}
              className={`min-h-10 rounded-full border px-3.5 text-sm font-semibold ${status === s ? "border-[var(--foreground)] bg-[var(--foreground)] text-white" : "border-[var(--border-strong)] text-[var(--foreground)]"}`}
            >
              {LABEL[s]}
            </button>
          ))}
        </div>
      </div>

      {error && <p role="alert" className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger-fg)]">{error}</p>}
      {reviews === null && <p className="text-sm text-[var(--muted-foreground)]">Loading…</p>}
      {reviews && reviews.length === 0 && !error && <p className="text-sm text-[var(--muted-foreground)]">No reviews in this list.</p>}

      {reviews && reviews.length > 0 && (
        <ul className="divide-y divide-[var(--border-subtle)]">
          {reviews.map((r) => (
            <li key={r.id} className="space-y-2 py-4">
              <p className="text-sm text-[var(--foreground)]">
                <span className="font-semibold">{r.name}</span>
                {r.country ? ` · ${r.country}` : ""} · rated {r.rating} of 5 ·{" "}
                <time dateTime={r.created_at}>{new Date(r.created_at).toLocaleDateString("en-GB")}</time>
              </p>
              <p className="whitespace-pre-line break-words text-sm text-[var(--foreground)]">{r.comment}</p>
              <div className="flex flex-wrap gap-2">
                {r.status !== "approved" && (
                  <button type="button" disabled={busyId === r.id} onClick={() => void decide(r.id, "approve")} className="min-h-10 rounded-xl bg-[var(--primary)] px-4 text-sm font-bold text-white disabled:opacity-60">
                    Approve and publish
                  </button>
                )}
                {r.status !== "rejected" && (
                  <button type="button" disabled={busyId === r.id} onClick={() => void decide(r.id, "reject")} className="min-h-10 rounded-xl border border-[var(--border-strong)] px-4 text-sm font-semibold text-[var(--foreground)] disabled:opacity-60">
                    {r.status === "approved" ? "Unpublish (reject)" : "Reject"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
