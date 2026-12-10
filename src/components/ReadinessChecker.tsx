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
  done: "bg-olive/15 text-olive",
  check: "bg-gold/20 text-foreground",
  todo: "bg-destructive/10 text-destructive",
} as const;

const STATUS_LABEL = { done: "Ready", check: "Check", todo: "Missing" } as const;
const field = "mt-1 w-full rounded-lg border bg-background px-3 py-2";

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
    <section aria-labelledby="readiness-heading" className="luxury-glass-card mt-8 rounded-3xl p-6 sm:p-8">
      <h2 id="readiness-heading" className="text-2xl font-extrabold text-[#111827]">Student readiness check</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        A quick check of what you have ready for Italian admission. It is guidance, not an admission decision.
      </p>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <label className="text-sm font-medium">Target level
          <select className={field} value={input.target} onChange={(e) => update("target", e.target.value as ReadinessInput["target"])}>
            <option value="bachelor">Bachelor's</option>
            <option value="master">Master's</option>
          </select>
        </label>
        <label className="text-sm font-medium">Academic pathway
          <select className={field} value={input.pathway} onChange={(e) => update("pathway", e.target.value as Pathway)}>
            {(Object.keys(PATHWAY_LABEL) as Pathway[]).map((key) => (
              <option key={key} value={key}>{PATHWAY_LABEL[key]}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">English proof
          <select className={field} value={input.english} onChange={(e) => update("english", e.target.value as ReadinessInput["english"])}>
            <option value="ielts">IELTS</option>
            <option value="toefl">TOEFL iBT</option>
            <option value="duolingo">Duolingo</option>
            <option value="pte">PTE</option>
            <option value="moi">Medium of Instruction (MOI)</option>
            <option value="none">None yet</option>
          </select>
        </label>
        <label className="text-sm font-medium">Overall score (optional)
          <input className={field} value={input.englishScore} onChange={(e) => update("englishScore", e.target.value)} placeholder="6.5" maxLength={12} />
        </label>
        <label className="text-sm font-medium md:col-span-2">DSU scholarship ISEE status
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
          <div className="rounded-2xl border border-black/8 bg-white/85 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">Readiness score</p>
                <p className="text-3xl font-black text-[#111827]" aria-live="polite">{result.score}%</p>
              </div>
              <p className="max-w-md text-sm text-[#111827]/90">{result.nextStep}</p>
            </div>
            <div className="h-2.5 w-full rounded-full bg-black/8 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D96B27] to-[#10B981] transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, result.score))}%` }}
              />
            </div>
          </div>

          <ul className="grid gap-2">
            {result.checklist.map((item) => (
              <li key={item.id} className="flex flex-wrap items-start justify-between gap-2 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="font-semibold">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.hint}</p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLE[item.status]}`}>
                  {STATUS_LABEL[item.status]}
                </span>
              </li>
            ))}
          </ul>

          <a
            href={result.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground sm:w-auto"
          >
            Get Free Profile Evaluation on WhatsApp
          </a>

          <form onSubmit={submitLead} className="mt-4 grid gap-3 rounded-xl border p-4 md:grid-cols-3">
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
            <p className="text-sm font-semibold md:col-span-3">Or send your details to a counsellor</p>
            <label className="text-sm font-medium">Name (optional)
              <input className={field} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="name" />
            </label>
            <label className="text-sm font-medium">WhatsApp number
              <input className={field} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" maxLength={32} inputMode="tel" autoComplete="tel" required />
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={leadState.kind === "sending" || !phone.trim()}
                className="w-full rounded-full border px-5 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                {leadState.kind === "sending" ? "Sending…" : "Send my details"}
              </button>
            </div>
            {leadState.kind === "done" && (
              <p className="text-sm text-olive md:col-span-3" role="status">
                {leadState.synced ? "Thank you. A counsellor will review your details." : "Thank you. Please also use the WhatsApp button so we can reach you quickly."}
              </p>
            )}
            {leadState.kind === "error" && (
              <p className="text-sm text-destructive md:col-span-3" role="alert">{leadState.message}</p>
            )}
          </form>
        </div>
      )}
    </section>
  );
}
