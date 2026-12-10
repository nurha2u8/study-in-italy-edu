import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { BRAND } from "@/data/brand";
import {
  ShieldCheck,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
} from "@/components/Icons";
import { Ambient3DBackdrop } from "@/components/motion";

export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Universal Portal Login Gateway – Euro-Bangla Student Helpline" },
      { name: "description", content: "Secure authenticated portal gateway for Euro-Bangla enrolled students and authorized administration." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();

  // Unified Form states
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [honeyBot, setHoneyBot] = useState(""); // Anti-bot honeypot

  // Feedback & security states
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  // Auto-detect existing active sessions and redirect accordingly
  useEffect(() => {
    let active = true;
    fetch("/api/portal/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data || !data.ok) {
          setCheckingSession(false);
          return;
        }
        setSuccessMsg(`Active session found. Redirecting to portal...`);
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

    // 1. Anti-bot honeypot check: automated scrapers populate hidden fields
    if (honeyBot) {
      setErrorMsg("Security check failed. Automated bot traffic dropped.");
      return;
    }

    setErrorMsg("");
    setSuccessMsg("");
    setLoading(true);

    try {
      const cleanId = identifier.trim();

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: cleanId, password }),
      });

      const data = await res.json() as { ok: boolean; role?: string; redirectTo?: string; error?: string };

      if (res.ok && data.ok) {
        setSuccessMsg("Authentication verified. Redirecting...");
        const target = data.redirectTo || (
          data.role === "student" ? "/student" :
          data.role === "consultant" ? "/admin" : // Consultants access the admin dashboard for now
          "/admin"
        );
        setTimeout(() => {
          window.location.href = target;
        }, 400);
      } else {
        setErrorMsg(data.error || "Access Denied: Invalid Portal ID/Email or password.");
      }
    } catch {
      setErrorMsg("Network error. Please check your internet connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-muted-foreground">Checking portal session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-[100dvh] flex flex-col items-center justify-center px-4 py-8 sm:px-6 lg:px-8 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      {/* Back to Euro-Bangla Website link */}
      <div className="w-full max-w-md mb-4 text-left">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors group"
        >
          <span className="group-hover:-translate-x-0.5 transition-transform">←</span>
          <span>Back to Euro-Bangla Website</span>
        </Link>
      </div>

      <div className="w-full max-w-md animate-in fade-in-50 zoom-in-95 duration-200">
        {/* Top Security Branding */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/20 px-3.5 py-1 text-xs font-bold text-primary shadow-2xs mb-3">
            <ShieldCheck className="h-4 w-4" />
            <span>256-Bit SSL Encrypted Portal Gateway</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Euro-Bangla Portal Login
          </h1>
          <p className="mt-1.5 text-xs text-muted-foreground max-w-sm mx-auto">
            Authorized gateway for enrolled paid students and agency administration.
          </p>
        </div>

        {/* Card Container */}
        <div className="rounded-3xl border border-border/80 bg-card/95 backdrop-blur-md p-6 sm:p-8 shadow-soft relative overflow-hidden">
          {/* Subtle glowing rainbow top edge */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-amber-500 via-rose-500 to-emerald-500" />

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            {/* Honeypot field (hidden from real users, catches bots) */}
            <div className="hidden" aria-hidden="true">
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeyBot}
                onChange={(e) => setHoneyBot(e.target.value)}
                placeholder="Leave blank"
              />
            </div>

            {/* Identifier input */}
            <div>
              <label className="block text-xs font-bold text-foreground mb-1.5">
                Portal Login ID or Email
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
                  <User className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Student ID, Portal Email or Username"
                  className="w-full rounded-2xl border border-border bg-background pl-10 pr-4 py-2.5 text-[16px] sm:text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary shadow-2xs transition"
                />
              </div>
            </div>

            {/* Password input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold text-foreground">Password</label>
                <a
                  href={`${BRAND.whatsappUrl}?text=${encodeURIComponent("Hi Euro-Bangla, I need password reset assistance for my portal account.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-bold text-primary hover:underline"
                >
                  Forgot password?
                </a>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-muted-foreground">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={4}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-2xl border border-border bg-background pl-10 pr-10 py-2.5 text-[16px] sm:text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary shadow-2xs transition font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-muted-foreground hover:text-foreground cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Feedback messages */}
            {errorMsg && (
              <div className="flex items-start gap-2.5 rounded-2xl bg-destructive/10 border border-destructive/20 p-3 text-xs font-semibold text-destructive animate-shake">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-start gap-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Submit button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground py-3 text-sm font-bold shadow-soft transition-all disabled:opacity-50 btn-interactive cursor-pointer"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin"></span>
                  <span>Verifying credentials...</span>
                </div>
              ) : (
                <>
                  <span>Sign In to Portal</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Security notice */}
          <div className="mt-6 pt-4 border-t border-border/60 text-center space-y-2">
            <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Anti-DDoS, brute-force rate-limiting & session isolation active</span>
            </div>

            <p className="text-[11px] text-muted-foreground">
              Need assistance or registration details?{" "}
              <a
                href={`${BRAND.whatsappUrl}?text=${encodeURIComponent("Hello! I need assistance with logging in to the Euro-Bangla portal.")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary font-bold hover:underline inline-flex items-center gap-1"
              >
                <span>WhatsApp Admissions Desk</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
