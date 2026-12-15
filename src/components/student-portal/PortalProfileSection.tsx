import { useState } from "react";
import type { PaidStudent } from "@/lib/student-store";
import { Lock, User } from "@/components/Icons";

interface PortalProfileSectionProps {
  student: PaidStudent;
  onSaveProfile: (patch: {
    name: string;
    phone: string;
    degreeLevel: "Bachelor" | "Master";
    targetYear: string;
    notes: string;
  }) => Promise<void>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<boolean>;
}

export function PortalProfileSection({
  student,
  onSaveProfile,
  onChangePassword,
}: PortalProfileSectionProps) {
  const [name, setName] = useState(student.name);
  const [phone, setPhone] = useState(student.phone || "");
  const [degreeLevel, setDegreeLevel] = useState<"Bachelor" | "Master">(
    student.degreeLevel === "Bachelor" ? "Bachelor" : "Master"
  );
  const [targetYear, setTargetYear] = useState(student.targetYear || "2027/28");
  const [notes, setNotes] = useState(student.profile?.notes || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passError, setPassError] = useState<string | null>(null);
  const [savingPass, setSavingPass] = useState(false);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await onSaveProfile({ name, phone, degreeLevel, targetYear, notes });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError(null);
    if (newPassword.length < 8) {
      setPassError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError("New password and confirmation do not match.");
      return;
    }
    setSavingPass(true);
    try {
      const ok = await onChangePassword(currentPassword, newPassword);
      if (ok) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <section aria-labelledby="profile-heading" className="grid gap-8 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <form
          onSubmit={handleProfileSubmit}
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 space-y-5"
        >
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--primary-text)]">
            <User className="h-4 w-4" />
            Student Profile
          </div>
          <h2
            id="profile-heading"
            className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)] sm:text-3xl"
          >
            Personal &amp; Academic Details
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-name" className="block text-sm font-semibold text-[var(--foreground)]">
                Full Name
              </label>
              <input
                id="prof-name"
                autoComplete="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1.5 min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-base sm:text-sm text-[var(--foreground)]"
              />
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-sm font-semibold text-[var(--foreground)]">
                Phone / WhatsApp
              </label>
              <input
                id="prof-phone"
                autoComplete="tel" inputMode="tel"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-base sm:text-sm text-[var(--foreground)]"
              />
            </div>

            <div>
              <label htmlFor="prof-level" className="block text-sm font-semibold text-[var(--foreground)]">
                Target Degree Level
              </label>
              <select
                id="prof-level"
                value={degreeLevel}
                onChange={(e) => setDegreeLevel(e.target.value as "Bachelor" | "Master")}
                className="mt-1.5 min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-base sm:text-sm text-[var(--foreground)]"
              >
                <option value="Bachelor">Bachelor&apos;s</option>
                <option value="Master">Master&apos;s</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-year" className="block text-sm font-semibold text-[var(--foreground)]">
                Target Academic Year
              </label>
              <input
                id="prof-year"
                type="text"
                value={targetYear}
                onChange={(e) => setTargetYear(e.target.value)}
                className="mt-1.5 min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-base sm:text-sm text-[var(--foreground)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-notes" className="block text-sm font-semibold text-[var(--foreground)]">
              Academic Background / Notes
            </label>
            <textarea
              id="prof-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-base text-[var(--foreground)] sm:text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="min-h-12 rounded-full bg-[var(--primary)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--primary-hover)] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]"
          >
            {savingProfile ? "Saving Profile…" : "Save Profile"}
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 space-y-6">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 space-y-3 text-xs">
          <h3 className="font-display text-lg font-bold text-[var(--foreground)]">
            Account &amp; Session
          </h3>
          <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
            <span className="text-[var(--muted-foreground)]">Student ID</span>
            <span className="font-medium text-[var(--foreground)]">{student.id}</span>
          </div>
          <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
            <span className="text-[var(--muted-foreground)]">Portal Email</span>
            <span className="font-medium text-[var(--foreground)]">{student.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--muted-foreground)]">Account Stage</span>
            <span className="font-medium text-[var(--foreground)]">
              {student.currentStage || "Active"}
            </span>
          </div>
        </div>

        <form
          onSubmit={handlePassSubmit}
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--primary-text)]">
            <Lock className="h-4 w-4" />
            Security
          </div>
          <h3 className="font-display text-lg font-bold text-[var(--foreground)]">
            Change Password
          </h3>

          <div>
            <label htmlFor="cur-pass" className="block text-sm font-semibold text-[var(--foreground)]">
              Current Password
            </label>
            <input
              id="cur-pass"
                autoComplete="current-password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="mt-1 min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-base sm:text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label htmlFor="new-pass" className="block text-sm font-semibold text-[var(--foreground)]">
              New Password
            </label>
            <input
              id="new-pass"
                autoComplete="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              className="mt-1 min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-base sm:text-sm text-[var(--foreground)]"
            />
          </div>

          <div>
            <label htmlFor="conf-pass" className="block text-sm font-semibold text-[var(--foreground)]">
              Confirm New Password
            </label>
            <input
              id="conf-pass"
                autoComplete="new-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="mt-1 min-h-12 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2 text-base sm:text-sm text-[var(--foreground)]"
            />
          </div>

          {passError && (
            <div role="alert" className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger-fg)]">
              {passError}
            </div>
          )}

          <button
            type="submit"
            disabled={savingPass}
            className="min-h-12 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--background)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-subtle)] disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus-ring)]"
          >
            {savingPass ? "Updating…" : "Update Password"}
          </button>
        </form>
      </div>
    </section>
  );
}
