import { consultationSubmissionSchema } from "@/lib/submission-schemas";
import { useState } from "react";
import { submitConsultationRequest } from "@/lib/submissions.functions";
import { BRAND } from "@/data/brand";
import logo from "@/assets/euro-bangla-logo.png";
import { WhatsAppIcon, FacebookIcon, PhoneBrandIcon, EmailBrandIcon, Phone, Mail, MapPin, ExternalLink, Send } from "@/components/Icons";

const empty = { name: "", phone: "", email: "", city: "", level: "Master's", last_degree: "", cgpa: "", english_test: "", intake: "", message: "" };
const inp = "rounded-xl border border-border/80 bg-background px-3.5 py-2.5 font-normal focus:outline-none focus:ring-2 focus:ring-primary shadow-2xs";

export function ConsultationForm() {
  const [f, setF] = useState(empty);
  const [hpWebsite, setHpWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [showWaButton, setShowWaButton] = useState(false);

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setShowWaButton(false);

    // Bot detection: Silent discard if honeypot filled
    if (hpWebsite) {
      setF(empty);
      return setMsg({ ok: true, t: "Your request has been received!" });
    }

    if (typeof window !== "undefined") {
      const last = Number(sessionStorage.getItem("last_consultation_time") || "0");
      if (Date.now() - last < 10000) {
        return setMsg({ ok: false, t: "Please wait a few seconds before submitting again." });
      }
      sessionStorage.setItem("last_consultation_time", String(Date.now()));
    }

    if (f.name.trim().length < 2 || f.phone.trim().length < 6) {
      return setMsg({ ok: false, t: "Please enter your name and a phone / WhatsApp number." });
    }
    const validation = consultationSubmissionSchema.safeParse({ ...f, hp_website: hpWebsite });
    if (!validation.success) return setMsg({ ok: false, t: validation.error.issues[0]?.message ?? "Please check your details." });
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
        setBusy(false);
        return setMsg({ ok: false, t: result.error || "Could not save your request. Please try again." });
      }
    } catch {
      setBusy(false);
      return setMsg({ ok: false, t: "Could not save your request. Please try again." });
    }
    setBusy(false);
    setShowWaButton(true);

    setMsg({
      ok: true,
      t: "Thank you! Your consultation request was saved. A counsellor will review your details and respond via WhatsApp. Tap the button below to open WhatsApp when you're ready:",
    });
    setF(empty);
  }

  return (
    <section id="consultation" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-16">
      <div className="luxury-glass-card grid gap-8 overflow-hidden rounded-3xl p-6 md:grid-cols-[1fr_1.4fr] md:p-10">
        <div>
          <img src={logo} alt={`${BRAND.name} logo`} className="h-24 w-24 rounded-2xl bg-background object-contain shadow-xs border border-border/40" />
          <p className="mt-4 text-xs font-bold uppercase tracking-wider text-olive">Free consultation</p>
          <h2 className="mt-1 text-3xl font-bold">Apply with {BRAND.name}</h2>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{BRAND.tagline}. Tell us about your studies and we'll help you choose universities, prepare documents, CIMEA and your visa file — free first consultation.</p>
          <p className="mt-3 text-xs italic text-muted-foreground">{BRAND.motto}</p>
          <ul className="mt-5 grid gap-2.5 text-xs">
            <li className="flex items-center gap-2">
              <PhoneBrandIcon className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Italy Helpline: <a href={`tel:${BRAND.phoneIt.replace(/\s/g, "")}`} className="font-bold text-foreground hover:text-primary hover:underline">{BRAND.phoneIt}</a></span>
            </li>
            <li className="flex items-center gap-2">
              <WhatsAppIcon className="h-4 w-4 text-[#25D366] shrink-0 fill-current" />
              <span>WhatsApp: <a href={BRAND.whatsappUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-[#25D366] hover:underline">{BRAND.whatsapp}</a></span>
            </li>
            <li className="flex items-center gap-2">
              <EmailBrandIcon className="h-4 w-4 text-[#EA4335] shrink-0 fill-current" />
              <span>Official Email: <a href={`mailto:${BRAND.email}`} className="font-semibold text-foreground hover:underline break-all">{BRAND.email}</a></span>
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-olive shrink-0" />
              <span className="text-muted-foreground">{BRAND.offices}</span>
            </li>
            <li className="flex items-center gap-2">
              <FacebookIcon className="h-4 w-4 text-[#1877F2] shrink-0 fill-current" />
              <span>Facebook Group: <a href={BRAND.facebook} target="_blank" rel="noopener noreferrer" className="font-bold text-[#1877F2] hover:underline flex items-center gap-1">Community Hub <ExternalLink className="h-3 w-3 inline" /></a></span>
            </li>
          </ul>

          {/* Quick Platform Connect Action Buttons */}
          <div className="mt-6 flex flex-wrap gap-2 pt-2">
            <a
              href={BRAND.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full wa-brand-btn px-3.5 py-1.5 text-xs font-bold shadow-xs btn-interactive"
            >
              <WhatsAppIcon className="h-3.5 w-3.5 fill-current" />
              <span>WhatsApp</span>
            </a>
            <a
              href={BRAND.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full fb-brand-btn px-3.5 py-1.5 text-xs font-bold shadow-xs btn-interactive"
            >
              <FacebookIcon className="h-3.5 w-3.5 fill-current" />
              <span>Facebook</span>
            </a>
            <a
              href={`tel:${BRAND.phoneIt.replace(/\s/g, "")}`}
              className="inline-flex items-center gap-1.5 rounded-full phone-brand-btn px-3.5 py-1.5 text-xs font-bold shadow-xs btn-interactive"
            >
              <PhoneBrandIcon className="h-3.5 w-3.5 fill-current" />
              <span>Call Italy</span>
            </a>
            <a
              href={`mailto:${BRAND.email}`}
              className="inline-flex items-center gap-1.5 rounded-full email-brand-btn px-3.5 py-1.5 text-xs font-bold shadow-xs btn-interactive"
            >
              <EmailBrandIcon className="h-3.5 w-3.5 fill-current" />
              <span>Email Us</span>
            </a>
          </div>
        </div>

        {/* Consultation Request Form: the grid's second column */}
        <form onSubmit={submit} className="grid content-start gap-3.5 text-xs sm:grid-cols-2">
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

            <label className="grid gap-1 font-bold text-foreground">Full name *<input required value={f.name} onChange={set("name")} maxLength={120} className={inp} placeholder="Your full name" /></label>
            <label className="grid gap-1 font-bold text-foreground">Phone / WhatsApp *<input required value={f.phone} onChange={set("phone")} maxLength={40} placeholder="+880 1..." className={inp} /></label>
            <label className="grid gap-1 font-bold text-foreground">Email<input type="email" value={f.email} onChange={set("email")} maxLength={200} placeholder="your.email@example.com" className={inp} /></label>
            <label className="grid gap-1 font-bold text-foreground">Your city / district<input value={f.city} onChange={set("city")} maxLength={120} placeholder="e.g. Dhaka, Bangladesh" className={inp} /></label>
            <label className="grid gap-1 font-bold text-foreground">I want to apply for
              <select value={f.level} onChange={set("level")} className={inp}>
                <option>Bachelor's</option>
                <option>Master's</option>
                <option>PhD</option>
                <option>Not sure yet</option>
              </select>
            </label>
            <label className="grid gap-1 font-bold text-foreground">Preferred intake<input value={f.intake} onChange={set("intake")} maxLength={60} placeholder="e.g. September 2027" className={inp} /></label>
            <label className="grid gap-1 font-bold text-foreground">Last degree & subject<input value={f.last_degree} onChange={set("last_degree")} maxLength={200} placeholder="e.g. BSc in CSE / BBA" className={inp} /></label>
            <label className="grid gap-1 font-bold text-foreground">CGPA / GPA<input value={f.cgpa} onChange={set("cgpa")} maxLength={40} placeholder="e.g. 3.25 / 4.00" className={inp} /></label>
            <label className="grid gap-1 font-bold text-foreground sm:col-span-2">Message<textarea value={f.message} onChange={set("message")} maxLength={2000} rows={3} placeholder="Subjects or universities you are interested in, questions about DSU scholarships..." className="rounded-xl border border-border/80 bg-background p-3 font-normal focus:outline-none focus:ring-2 focus:ring-primary shadow-2xs" /></label>
            <button disabled={busy} className="rounded-full wa-brand-btn px-6 py-3.5 font-bold shadow-md disabled:opacity-60 sm:col-span-2 btn-interactive flex items-center justify-center gap-2 text-sm">
              <WhatsAppIcon className="h-5 w-5 fill-current shrink-0" />
              <span>{busy ? "Sending…" : "Get Free Consultation →"}</span>
            </button>
            {msg && (
              <div className={`sm:col-span-2 rounded-2xl p-4 text-center ${msg.ok ? "bg-olive/15 text-foreground" : "bg-destructive/10 text-destructive"}`}>
                <p className="font-bold text-xs">{msg.t}</p>
                {showWaButton && (
                  <a
                    href="#"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center justify-center gap-2 rounded-full wa-brand-btn px-6 py-2.5 text-xs font-bold text-white shadow-md transition btn-interactive"
                  >
                    <WhatsAppIcon className="h-4 w-4 fill-current shrink-0" />
                    <span>Open WhatsApp Now</span>
                  </a>
                )}
              </div>
            )}
          </form>
      </div>
    </section>
  );
}