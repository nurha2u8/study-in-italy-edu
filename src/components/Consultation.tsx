import { consultationSubmissionSchema } from "@/lib/submission-schemas";
import { useId, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CheckCircle2, Circle, Clock } from "lucide-react";
import { submitConsultationRequest } from "@/lib/submissions.functions";
import { BRAND } from "@/data/brand";
import logo from "@/assets/euro-bangla-logo.png";
import { WhatsAppIcon, FacebookIcon, PhoneBrandIcon, EmailBrandIcon, MapPin, ExternalLink } from "@/components/Icons";

const empty = { name: "", phone: "", email: "", city: "", level: "Master's", last_degree: "", cgpa: "", english_test: "", intake: "", message: "" };
type Fields = typeof empty;
type FieldKey = keyof Fields;

/** A generic opening message: no personal details go into the link. */
export const CONSULTATION_WHATSAPP_URL = `${BRAND.whatsappUrl}?text=${encodeURIComponent(
  "Hello Euro-Bangla, I sent a consultation request on your website.",
)}`;

/** Used when the request could not be recorded: does not claim anything was sent. */
export const CONSULTATION_HELP_WHATSAPP_URL = `${BRAND.whatsappUrl}?text=${encodeURIComponent(
  "Hello Euro-Bangla, I would like a consultation about studying in Italy.",
)}`;

const FRIENDLY: Partial<Record<FieldKey, string>> = {
  email: "Enter a valid email address, or leave it empty.",
  level: "Choose the level you want to apply for.",
};

const inputCls =
  "min-h-11 w-full rounded-xl border bg-[var(--background)] px-3.5 text-base text-[var(--foreground)] placeholder:text-[var(--subtle-foreground)] sm:text-sm";

export function ConsultationForm() {
  const uid = useId();
  const [f, setF] = useState<Fields>(empty);
  const [hpWebsite, setHpWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  const id = (k: string) => `${uid}-${k}`;
  const set = (k: FieldKey) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF({ ...f, [k]: e.target.value });
    if (errors[k]) setErrors({ ...errors, [k]: undefined });
  };

  function focusFirstError(next: Partial<Record<FieldKey, string>>) {
    const first = (Object.keys(next) as FieldKey[]).find((k) => next[k]);
    if (first) requestAnimationFrame(() => document.getElementById(id(first))?.focus());
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);

    // Bot detection: silently accept and discard when the honeypot is filled.
    if (hpWebsite) {
      setF(empty);
      setSent(true);
      return;
    }

    const next: Partial<Record<FieldKey, string>> = {};
    if (f.name.trim().length < 2) next.name = "Enter your name (at least 2 characters).";
    if (f.phone.trim().replace(/\D/g, "").length < 6) next.phone = "Enter a phone or WhatsApp number we can reach you on.";
    const validation = consultationSubmissionSchema.safeParse({ ...f, hp_website: hpWebsite });
    if (!validation.success) {
      for (const issue of validation.error.issues) {
        const k = issue.path[0] as FieldKey | undefined;
        if (k && k in empty && !next[k]) next[k] = FRIENDLY[k] ?? issue.message;
      }
    }
    if (Object.keys(next).length) {
      setErrors(next);
      focusFirstError(next);
      return;
    }

    if (typeof window !== "undefined") {
      const last = Number(sessionStorage.getItem("last_consultation_time") || "0");
      if (Date.now() - last < 10000) {
        setFormError("Please wait a few seconds before sending again.");
        return;
      }
      sessionStorage.setItem("last_consultation_time", String(Date.now()));
    }

    setBusy(true);
    try {
      const result = await submitConsultationRequest({
        data: {
          name: f.name.trim(),
          phone: f.phone.trim(),
          email: f.email.trim() || undefined,
          city: f.city.trim() || undefined,
          level: f.level,
          last_degree: f.last_degree.trim() || undefined,
          cgpa: f.cgpa.trim() || undefined,
          intake: f.intake.trim() || undefined,
          message: f.message.trim() || undefined,
          hp_website: hpWebsite,
        },
      });
      if (!result.success) {
        setFormError(result.error || "We could not send your request. Please try again, or message us on WhatsApp.");
        return;
      }
      setF(empty);
      setErrors({});
      setSent(true);
      requestAnimationFrame(() => statusRef.current?.focus());
    } catch {
      setFormError("We could not send your request. Please try again, or message us on WhatsApp.");
    } finally {
      setBusy(false);
    }
  }

  const field = (k: FieldKey, label: string, input: (props: Record<string, unknown>) => React.ReactNode, opts: { required?: boolean; hint?: string; wide?: boolean } = {}) => {
    const err = errors[k];
    const describedBy = [opts.hint ? id(`${k}-hint`) : null, err ? id(`${k}-error`) : null].filter(Boolean).join(" ") || undefined;
    return (
      <div className={`flex flex-col gap-1.5 ${opts.wide ? "sm:col-span-2" : ""}`}>
        <label htmlFor={id(k)} className="text-sm font-semibold text-[var(--foreground)]">
          {label}
          {opts.required ? <span className="text-[var(--status-danger-fg)]"> *</span> : <span className="font-normal text-[var(--muted-foreground)]"> (optional)</span>}
        </label>
        {input({
          id: id(k),
          value: f[k],
          onChange: set(k),
          "aria-invalid": err ? true : undefined,
          "aria-describedby": describedBy,
          "aria-required": opts.required || undefined,
          className: `${inputCls} ${err ? "border-[var(--status-danger-border)]" : "border-[var(--border-strong)]"}`,
        })}
        {opts.hint && <p id={id(`${k}-hint`)} className="text-xs text-[var(--muted-foreground)]">{opts.hint}</p>}
        {err && <p id={id(`${k}-error`)} className="text-sm font-medium text-[var(--status-danger-fg)]">{err}</p>}
      </div>
    );
  };

  return (
    <section id="consultation" aria-labelledby={id("heading")} className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-16">
      <div className="grid gap-8 overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:p-8 lg:grid-cols-[1fr_1.5fr] lg:p-10">
        <div>
          <img src={logo} alt={`${BRAND.name} logo`} className="h-20 w-20 rounded-2xl border border-[var(--border-subtle)] bg-[var(--background)] object-contain" />
          <h2 id={id("heading")} className="mt-5 font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)] sm:text-3xl">
            Ask {BRAND.name} about studying in Italy
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
            Tell us about your studies and what you want to do. An adviser reads your request and contacts you to talk about
            universities, documents, CIMEA and the visa.
          </p>
          <ul className="mt-6 grid gap-3 text-sm">
            <li className="flex items-start gap-2.5">
              <WhatsAppIcon className="mt-0.5 h-4 w-4 shrink-0 fill-current text-[#128C4A]" />
              <span>
                WhatsApp:{" "}
                <a href={BRAND.whatsappUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--foreground)] underline underline-offset-4">
                  {BRAND.whatsapp}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <PhoneBrandIcon className="mt-0.5 h-4 w-4 shrink-0 fill-current text-[var(--primary)]" />
              <span>
                Italy phone:{" "}
                <a href={`tel:${BRAND.phoneIt.replace(/\s/g, "")}`} className="font-semibold text-[var(--foreground)] underline underline-offset-4">{BRAND.phoneIt}</a>
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <EmailBrandIcon className="mt-0.5 h-4 w-4 shrink-0 fill-current text-[var(--primary)]" />
              <span className="min-w-0">
                Email:{" "}
                <a href={`mailto:${BRAND.email}`} className="break-all font-semibold text-[var(--foreground)] underline underline-offset-4">{BRAND.email}</a>
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--primary)]" />
              <span className="text-[var(--muted-foreground)]">{BRAND.offices}</span>
            </li>
            <li className="flex items-center gap-2.5">
              <FacebookIcon className=" h-4 w-4 shrink-0 fill-current text-[#1877F2]" />
              <a href={BRAND.facebook} target="_blank" rel="noopener noreferrer" className="-my-2.5 inline-flex min-h-10 items-center gap-1 font-semibold text-[var(--foreground)] underline underline-offset-4">
                Facebook community <ExternalLink className="h-3.5 w-3.5" />
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </li>
          </ul>
        </div>

        <div>
          {sent ? (
            <div ref={statusRef} tabIndex={-1} role="status" className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--background)] p-5 outline-none sm:p-6" data-testid="consultation-sent">
              <h3 className="font-display text-xl font-extrabold text-[var(--foreground)]">Your request has been sent</h3>
              <ul className="mt-4 space-y-3 text-sm" aria-label="Request status">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-success-fg)]" />
                  <span><span className="font-semibold text-[var(--foreground)]">Request sent.</span> <span className="text-[var(--muted-foreground)]">Our team reviews new requests.</span></span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Circle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--muted-foreground)]" />
                  <span><span className="font-semibold text-[var(--foreground)]">Appointment not booked yet.</span> <span className="text-[var(--muted-foreground)]">There is no fixed time until an adviser agrees one with you.</span></span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Clock aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[var(--status-warning-fg)]" />
                  <span><span className="font-semibold text-[var(--foreground)]">Follow-up pending.</span> <span className="text-[var(--muted-foreground)]">An adviser will contact you on the number you gave.</span></span>
                </li>
              </ul>
              <p className="mt-4 text-sm text-[var(--foreground)]">To be sure we have your request, you can also message us on WhatsApp.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <a href={CONSULTATION_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0E6B38] px-5 text-sm font-bold text-white hover:bg-[#0B5A2F]">
                  <WhatsAppIcon className="h-4 w-4 shrink-0 fill-current" /> Message us on WhatsApp
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
                <button type="button" onClick={() => setSent(false)} className="inline-flex min-h-11 items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--foreground)]">
                  Send another request
                </button>
              </div>
            </div>
          ) : (
            <form ref={formRef} onSubmit={submit} noValidate className="grid content-start gap-4 sm:grid-cols-2" aria-describedby={id("required-note")}>
              {/* Honeypot field for bot mitigation */}
              <input type="text" name="hp_website" value={hpWebsite} onChange={(e) => setHpWebsite(e.target.value)} tabIndex={-1} autoComplete="off" style={{ display: "none" }} aria-hidden="true" />
              <p id={id("required-note")} className="text-xs text-[var(--muted-foreground)] sm:col-span-2">
                Fields marked <span className="text-[var(--status-danger-fg)]">*</span> are required.
              </p>
              {field("name", "Full name", (p) => <input {...p} maxLength={120} autoComplete="name" />, { required: true })}
              {field("phone", "Phone or WhatsApp", (p) => <input {...p} type="tel" inputMode="tel" maxLength={40} autoComplete="tel" placeholder="+880 1…" />, { required: true, hint: "Include the country code." })}
              {field("email", "Email", (p) => <input {...p} type="email" inputMode="email" maxLength={200} autoComplete="email" />)}
              {field("city", "City or district", (p) => <input {...p} maxLength={120} autoComplete="address-level2" placeholder="e.g. Dhaka" />)}
              {field("level", "I want to apply for", (p) => (
                <select {...p}>
                  <option>Bachelor's</option>
                  <option>Master's</option>
                  <option>PhD</option>
                  <option>Not sure yet</option>
                </select>
              ), { required: true })}
              {field("intake", "Preferred intake", (p) => <input {...p} maxLength={60} placeholder="e.g. September 2027" />)}
              {field("last_degree", "Last degree and subject", (p) => <input {...p} maxLength={200} placeholder="e.g. BSc in CSE" />)}
              {field("cgpa", "CGPA / GPA", (p) => <input {...p} maxLength={40} placeholder="e.g. 3.25 / 4.00" />)}
              {field("message", "Your question", (p) => <textarea {...p} maxLength={2000} rows={4} placeholder="Subjects or universities you are thinking about, or what you would like to ask." className={`${String(p["className"])} py-2.5`} />, { wide: true })}

              <p className="text-xs leading-relaxed text-[var(--muted-foreground)] sm:col-span-2">
                We use these details to reply to your request. Do not send passport numbers or documents here. See our{" "}
                <Link to="/privacy-policy" className="font-semibold text-[var(--foreground)] underline underline-offset-4">privacy policy</Link>.
              </p>

              {formError && (
                <div role="alert" className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger-fg)] sm:col-span-2">
                  <p>{formError}</p>
                  <a href={CONSULTATION_HELP_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-10 items-center gap-1.5 font-bold text-[var(--status-danger-fg)] underline underline-offset-4">
                    <WhatsAppIcon className="h-4 w-4 shrink-0 fill-current" /> Message us on WhatsApp
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                aria-busy={busy || undefined}
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--primary)] px-6 text-sm font-bold text-white hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2 sm:justify-self-start"
              >
                {busy ? "Sending…" : "Send consultation request"}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
