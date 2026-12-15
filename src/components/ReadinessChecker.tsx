import { useMemo, useState } from "react";
import {
  evaluateReadiness,
  PATHWAY_LABEL,
  readinessInputSchema,
  type Pathway,
  type ReadinessInput,
} from "@/lib/readiness";

const DEFAULT_INPUT: ReadinessInput = {
  target: "bachelor",
  pathway: "hsc_12",
  english: "ielts",
  englishScore: "",
  dsuIsee: "not_started",
};

const STATUS_STYLE = {
  done: "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)]",
  check: "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]",
  todo: "border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]",
} as const;

const STATUS_LABEL = { done: "Ready", check: "Check", todo: "Missing" } as const;
const field =
  "mt-1.5 min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3 text-base text-[var(--foreground)] sm:text-sm";
const labelCls = "text-xs font-semibold text-[var(--muted-foreground)]";

export function ReadinessChecker() {
  const [input, setInput] = useState<ReadinessInput>(DEFAULT_INPUT);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [leadState, setLeadState] = useState<
    { kind: "idle" } | { kind: "sending" } | { kind: "done"; synced: boolean } | { kind: "error"; message: string }
  >({ kind: "idle" });

  const parsed = readinessInputSchema.safeParse(input);
  const result = useMemo(() => (parsed.success ? evaluateReadiness(parsed.data) : null), [parsed.success, input]);

  const update = <K extends keyof ReadinessInput>(key: K, value: ReadinessInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }));

  async function submitLead(event: React.FormEvent) {
    event.preventDefault();
    if (honeypot) {
      setLeadState({ kind: "done", synced: true });
      return;
    }
    setLeadState({ kind: "sending" });
    try {
      const res = await fetch("/api/eligibility/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, name, phone }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; synced?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setLeadState({ kind: "error", message: data.error ?? "We could not save your details. Please use the WhatsApp button." });
        return;
      }
      setLeadState({ kind: "done", synced: Boolean(data.synced) });
    } catch {
      setLeadState({ kind: "error", message: "Network error. Please use the WhatsApp button instead." });
    }
  }

  return (
    <section aria-labelledby="readiness-heading" className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-6">
      <h3 id="readiness-heading" className="text-lg font-bold text-[var(--foreground)]">Readiness self-check</h3>
      <p className="mt-1 text-sm text-[var(--muted-foreground)]">
        What you have ready for an Italian application. It is guidance, not an admission decision.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <label className={labelCls}>Target level
          <select className={field} value={input.target} onChange={(e) => update("target", e.target.value as ReadinessInput["target"])}>
            <option value="bachelor">Bachelor's</option>
            <option value="master">Master's</option>
          </select>
        </label>
        <label className={labelCls}>Academic pathway
          <select className={field} value={input.pathway} onChange={(e) => update("pathway", e.target.value as Pathway)}>
            {(Object.keys(PATHWAY_LABEL) as Pathway[]).map((key) => (
              <option key={key} value={key}>{PATHWAY_LABEL[key]}</option>
            ))}
          </select>
        </label>
        <label className={labelCls}>English proof
          <select className={field} value={input.english} onChange={(e) => update("english", e.target.value as ReadinessInput["english"])}>
            <option value="ielts">IELTS</option>
            <option value="toefl">TOEFL iBT</option>
            <option value="duolingo">Duolingo</option>
            <option value="pte">PTE</option>
            <option value="moi">Medium of Instruction (MOI)</option>
            <option value="none">None yet</option>
          </select>
        </label>
        <label className={labelCls}>Overall score (optional)
          <input className={field} value={input.englishScore} onChange={(e) => update("englishScore", e.target.value)} placeholder="6.5" maxLength={12} />
        </label>
        <label className={`${labelCls} md:col-span-2`}>DSU scholarship ISEE status
          <select className={field} value={input.dsuIsee} onChange={(e) => update("dsuIsee", e.target.value as ReadinessInput["dsuIsee"])}>
            <option value="ready">ISEE ready</option>
            <option value="in_progress">ISEE in progress</option>
            <option value="not_started">ISEE not started</option>
            <option value="unsure">Not sure</option>
          </select>
        </label>
      </div>

      {result && (
        <div className="mt-6 space-y-4">
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[var(--muted-foreground)]">Items ready</p>
                <p className="text-3xl font-extrabold text-[var(--foreground)] tabular-nums" aria-live="polite">{result.score}%</p>
              </div>
              <p className="max-w-md text-sm text-[var(--foreground)]"><span className="font-semibold">Next: </span>{result.nextStep}</p>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div
                className="h-full rounded-full bg-[var(--primary)] transition-[width] duration-500 motion-reduce:transition-none"
                style={{ width: `${Math.min(100, Math.max(0, result.score))}%` }}
              />
            </div>
            <p className="text-xs text-[var(--muted-foreground)]">The percentage only counts the four items below. It does not predict admission.</p>
          </div>

          <ul className="grid gap-2">
            {result.checklist.map((item) => (
              <li key={item.id} className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] p-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--foreground)]">{item.label}</p>
                  <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">{item.hint}</p>
                </div>
                <span className={`shrink-0 rounded-full border px-3 py-0.5 text-xs font-semibold ${STATUS_STYLE[item.status]}`}>
                  {STATUS_LABEL[item.status]}
                </span>
              </li>
            ))}
          </ul>

          <a
            href={result.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-[var(--primary)] px-6 text-sm font-bold text-white hover:bg-[var(--primary-hover)] sm:w-auto"
          >
            Ask a counsellor on WhatsApp
            <span className="sr-only"> (opens in a new tab)</span>
          </a>

          <form onSubmit={submitLead} className="mt-4 grid gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] p-4 md:grid-cols-3">
            {/* Honeypot field for bot mitigation */}
            <input
              type="text"
              name="company_website"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />
            <p className="text-sm font-semibold text-[var(--foreground)] md:col-span-3">Or send your details to a counsellor</p>
            <label className={labelCls}>Name (optional)
              <input className={field} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" />
            </label>
            <label className={labelCls}>WhatsApp number
              <input className={field} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" maxLength={32} inputMode="tel" autoComplete="tel" required />
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={leadState.kind === "sending" || !phone.trim()}
                className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--foreground)] disabled:opacity-60"
              >
                {leadState.kind === "sending" ? "Sending…" : "Send my details"}
              </button>
            </div>
            {leadState.kind === "done" && (
              <p className="text-sm text-[var(--status-success-fg)] md:col-span-3" role="status">
                {leadState.synced ? "Thank you. A counsellor will review your details." : "Thank you. Please also use the WhatsApp button so we can reach you quickly."}
              </p>
            )}
            {leadState.kind === "error" && (
              <p className="text-sm text-[var(--status-danger-fg)] md:col-span-3" role="alert">{leadState.message}</p>
            )}
          </form>
        </div>
      )}
    </section>
  );
}
