import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/data/brand";
import { AlertCircle, CheckCircle2 } from "@/components/Icons";

export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in – Euro-Bangla Student Helpline" },
      { name: "description", content: "Sign in to the Euro-Bangla student workspace or the staff dashboard." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: LoginPage,
});

const PASSWORD_HELP_URL = `${BRAND.whatsappUrl}?text=${encodeURIComponent(
  "Hi Euro-Bangla, I need help resetting my portal password.",
)}`;
const ACCOUNT_HELP_URL = `${BRAND.whatsappUrl}?text=${encodeURIComponent("Hello! I need help signing in to the Euro-Bangla portal.")}`;

const inputCls =
  "min-h-12 w-full rounded-xl border bg-[var(--background)] px-3.5 text-base text-[var(--foreground)] placeholder:text-[var(--subtle-foreground)]";

function LoginPage() {
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [honeyBot, setHoneyBot] = useState(""); // Anti-bot honeypot
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const identifierRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // Redirect an active session to its workspace.
  useEffect(() => {
    let active = true;
    fetch("/api/portal/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !data.ok) {
          setCheckingSession(false);
          return;
        }
        setSuccessMsg("You are already signed in. Opening your workspace…");
        const dest = data.role === "student" ? "/student" : "/admin";
        setTimeout(() => {
          navigate({ to: dest });
        }, 500);
      })
      .catch(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Automated scrapers fill the hidden field.
    if (honeyBot) {
      setErrorMsg("We could not process this sign-in. Please try again.");
      return;
    }

    const cleanId = identifier.trim();
    const nextErrors: { identifier?: string; password?: string } = {};
    if (!cleanId) nextErrors.identifier = "Enter your portal ID, email or phone number.";
    if (!password) nextErrors.password = "Enter your password.";
    setFieldErrors(nextErrors);
    setErrorMsg("");
    setSuccessMsg("");
    if (nextErrors.identifier || nextErrors.password) {
      (nextErrors.identifier ? identifierRef : passwordRef).current?.focus();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: cleanId, password }),
      });

      const data = (await res.json()) as { ok: boolean; role?: string; redirectTo?: string; error?: string };

      if (res.ok && data.ok) {
        const target =
          data.redirectTo ||
          (data.role === "student" ? "/student" : data.role === "consultant" ? "/admin" : "/admin");
        setSuccessMsg(target === "/student" ? "Signed in. Opening your student workspace…" : "Signed in. Opening the staff dashboard…");
        setTimeout(() => {
          window.location.href = target;
        }, 400);
      } else {
        // Never keep a password that did not work.
        setPassword("");
        setErrorMsg(
          res.status === 429
            ? "Too many failed attempts from this connection. Please wait 15 minutes and try again."
            : res.status === 401
              ? "The details you entered do not match an active account. Check them and try again."
              : data.error || "We could not sign you in. Please try again.",
        );
        passwordRef.current?.focus();
      }
    } catch {
      setPassword("");
      setErrorMsg("We could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="flex items-center justify-center px-4 py-16" role="status">
        <div className="flex flex-col items-center gap-3">
          <div aria-hidden="true" className="h-8 w-8 rounded-full border-2 border-[var(--primary)] border-t-transparent motion-safe:animate-spin" />
          <p className="text-sm font-semibold text-[var(--muted-foreground)]">Checking whether you are signed in…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 pb-24 pt-8 sm:px-6 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-16">
      <section aria-labelledby="signin-heading" className="w-full max-w-md lg:max-w-none">
        <h2 id="signin-heading" className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)]">
          Sign in to your account
        </h2>
        <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">For students with a portal account and for staff.</p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5" aria-describedby={errorMsg ? "login-error" : undefined}>
          <div className="hidden" aria-hidden="true">
            <input type="text" tabIndex={-1} autoComplete="off" value={honeyBot} onChange={(e) => setHoneyBot(e.target.value)} placeholder="Leave blank" />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-identifier" className="text-sm font-semibold text-[var(--foreground)]">
              Portal ID, email or phone number
            </label>
            <p id="login-identifier-hint" className="text-xs text-[var(--muted-foreground)]">Staff sign in with their email address.</p>
            <input
              ref={identifierRef}
              id="login-identifier"
              type="text"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              aria-invalid={fieldErrors.identifier ? true : undefined}
              aria-describedby={`login-identifier-hint${fieldErrors.identifier ? " login-identifier-error" : ""}`}
              className={`${inputCls} ${fieldErrors.identifier ? "border-[var(--status-danger-border)]" : "border-[var(--border-strong)]"}`}
            />
            {fieldErrors.identifier && (
              <p id="login-identifier-error" className="text-sm font-medium text-[var(--status-danger-fg)]">{fieldErrors.identifier}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-password" className="text-sm font-semibold text-[var(--foreground)]">Password</label>
            <div className="relative">
              <input
                ref={passwordRef}
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={fieldErrors.password ? true : undefined}
                aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
                className={`${inputCls} pr-20 ${fieldErrors.password ? "border-[var(--status-danger-border)]" : "border-[var(--border-strong)]"}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-pressed={showPassword}
                aria-controls="login-password"
                className="absolute inset-y-1 right-1 inline-flex min-w-16 items-center justify-center rounded-lg px-3 text-sm font-semibold text-[var(--primary-text)] hover:bg-[var(--surface-subtle)]"
              >
                {showPassword ? "Hide" : "Show"}
                <span className="sr-only"> password</span>
              </button>
            </div>
            {fieldErrors.password && (
              <p id="login-password-error" className="text-sm font-medium text-[var(--status-danger-fg)]">{fieldErrors.password}</p>
            )}
            <a
              href={PASSWORD_HELP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center self-start text-sm font-semibold text-[var(--primary-text)] underline underline-offset-4"
            >
              Forgotten your password? Ask the team on WhatsApp
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>

          <div aria-live="polite">
            {errorMsg && (
              <p id="login-error" role="alert" className="flex items-start gap-2.5 rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger-fg)]">
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </p>
            )}
            {successMsg && (
              <p role="status" className="flex items-start gap-2.5 rounded-xl border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-3 text-sm font-semibold text-[var(--status-success-fg)]">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || Boolean(successMsg)}
            aria-busy={loading || undefined}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-6 text-sm font-bold text-white hover:bg-[var(--primary-hover)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <span aria-hidden="true" className="h-4 w-4 rounded-full border-2 border-white border-t-transparent motion-safe:animate-spin" />}
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </section>

      <aside aria-labelledby="signin-help-heading" className="space-y-6 border-t border-[var(--border-subtle)] pt-8 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
        <h2 id="signin-help-heading" className="text-lg font-bold text-[var(--foreground)]">Who can sign in</h2>
        <dl className="space-y-4 text-sm leading-relaxed">
          <div>
            <dt className="font-semibold text-[var(--foreground)]">Students</dt>
            <dd className="mt-0.5 text-[var(--muted-foreground)]">
              Your adviser creates your account. After signing in you go to your workspace: next steps, applications,
              documents, deadlines and profile.
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-[var(--foreground)]">Staff</dt>
            <dd className="mt-0.5 text-[var(--muted-foreground)]">Sign in with your staff email to open the dashboard and staff-only reports.</dd>
          </div>
          <div>
            <dt className="font-semibold text-[var(--foreground)]">No account yet?</dt>
            <dd className="mt-0.5 text-[var(--muted-foreground)]">
              You do not need one to use the guides and tools.{" "}
              <Link to="/consultation" className="font-semibold text-[var(--primary-text)] underline underline-offset-4">Talk to an adviser</Link>{" "}
              or{" "}
              <a href={ACCOUNT_HELP_URL} target="_blank" rel="noopener noreferrer" className="font-semibold text-[var(--primary-text)] underline underline-offset-4">
                ask on WhatsApp<span className="sr-only"> (opens in a new tab)</span>
              </a>
              .
            </dd>
          </div>
        </dl>
        <p className="text-xs leading-relaxed text-[var(--muted-foreground)]">
          After 5 failed attempts from the same connection, sign-in pauses for 15 minutes. Sessions last up to 24 hours on this
          device; sign out on shared computers.
        </p>
        <Link to="/" className="inline-flex min-h-10 items-center text-sm font-semibold text-[var(--foreground)] underline underline-offset-4">
          Back to the website
        </Link>
      </aside>
    </div>
  );
}
