import { reportSubmissionSchema } from "@/lib/submission-schemas";
import { useState } from "react";
import { submitProgramReport } from "@/lib/submissions.functions";
import raw from "@/data/universities.json";

const LEVELS: Record<string, string> = { any: "Not sure / general", bachelors: "Bachelor's", masters: "Master's", phd: "PhD" };
const ISSUES: Record<string, string> = { missing: "Programme missing", incorrect: "Incorrect details", closed: "Programme no longer offered", link: "Broken link" };

export function ReportProgram({ slug }: { slug: string }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ level: "any", issue_type: "incorrect", programme: "", details: "", contact: "" });
  const [hpWebsite, setHpWebsite] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    if (f.details.trim().length < 5) return setMsg("Please describe the problem (at least 5 characters).");
    const validation = reportSubmissionSchema.safeParse({ ...f, slug, hp_website: hpWebsite });
    if (!validation.success) return setMsg(validation.error.issues[0]?.message ?? "Please check your details.");
    setBusy(true);

    try {
      const res = await submitProgramReport({
        data: {
          slug,
          level: f.level,
          issue_type: f.issue_type,
          programme: f.programme.trim() || undefined,
          details: f.details.trim(),
          contact: f.contact.trim() || undefined,
          hp_website: hpWebsite,
        },
      });

      setBusy(false);
      if (!res.success) {
        return setMsg(res.error || "Could not send report. Please try again.");
      }

      setF({ level: "any", issue_type: "incorrect", programme: "", details: "", contact: "" });
      setHpWebsite("");
      setMsg("Thanks! An admin will review your report.");
    } catch (err) {
      setBusy(false);
      setMsg(err instanceof Error ? err.message : "Could not send your report. Please try again.");
    }
  };

  if (!open) return (
    <div className="mt-8 rounded-2xl border border-dashed p-4 text-sm">
      Spotted a missing or wrong programme? <button onClick={() => setOpen(true)} className="font-semibold text-primary underline">Report it</button>
      {msg && <p className="mt-2 text-olive">{msg}</p>}
    </div>
  );
  return (
    <form onSubmit={submit} className="mt-8 grid gap-3 rounded-2xl border bg-card p-5 text-sm md:grid-cols-2">
      <h3 className="text-lg font-bold md:col-span-2">Report a programme issue</h3>
      
      {/* Honeypot field for bot mitigation */}
      <input
        type="text"
        name="hp_website"
        value={hpWebsite}
        onChange={(e) => setHpWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        style={{ display: "none" }}
        aria-hidden="true"
      />

      <label className="grid gap-1">Problem<select value={f.issue_type} onChange={set("issue_type")} className="rounded-lg border bg-background px-3 py-2">
        {Object.entries(ISSUES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="grid gap-1">Degree level<select value={f.level} onChange={set("level")} className="rounded-lg border bg-background px-3 py-2">
        {Object.entries(LEVELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
      <label className="grid gap-1 md:col-span-2">Programme name (optional)<input value={f.programme} onChange={set("programme")} maxLength={200} className="rounded-lg border bg-background px-3 py-2" /></label>
      <label className="grid gap-1 md:col-span-2">What's wrong? Include an official link if you can<textarea required value={f.details} onChange={set("details")} maxLength={2000} rows={3} className="rounded-lg border bg-background p-3" /></label>
      <label className="grid gap-1 md:col-span-2">Your email (optional, private)<input type="email" value={f.contact} onChange={set("contact")} maxLength={200} className="rounded-lg border bg-background px-3 py-2" /></label>
      <div className="flex items-center gap-3 md:col-span-2">
        <button disabled={busy} className="rounded-full bg-primary px-5 py-2 font-semibold text-primary-foreground disabled:opacity-60">{busy ? "Sending…" : "Send report"}</button>
        <button type="button" onClick={() => setOpen(false)}>Cancel</button>
        {msg && <span className="text-destructive">{msg}</span>}
      </div>
    </form>
  );
}
