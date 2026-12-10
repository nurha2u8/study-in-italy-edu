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
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5"
        >
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--primary)]">
            <User className="h-4 w-4" />
            Student Profile
          </div>
          <h2
            id="profile-heading"
            className="font-serif text-2xl font-semibold text-[var(--ink-primary)]"
          >
            Personal &amp; Academic Details
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-[var(--ink-primary)]">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-xs font-medium text-[var(--ink-primary)]">
                Phone / WhatsApp
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
              />
            </div>

            <div>
              <label htmlFor="prof-level" className="block text-xs font-medium text-[var(--ink-primary)]">
                Target Degree Level
              </label>
              <select
                id="prof-level"
                value={degreeLevel}
                onChange={(e) => setDegreeLevel(e.target.value as "Bachelor" | "Master")}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
              >
                <option value="Bachelor">Bachelor&apos;s</option>
                <option value="Master">Master&apos;s</option>
              </select>
            </div>

            <div>
              <label htmlFor="prof-year" className="block text-xs font-medium text-[var(--ink-primary)]">
                Target Academic Year
              </label>
              <input
                id="prof-year"
                type="text"
                value={targetYear}
                onChange={(e) => setTargetYear(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-notes" className="block text-xs font-medium text-[var(--ink-primary)]">
              Academic Background / Notes
            </label>
            <textarea
              id="prof-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="min-h-[44px] rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-medium text-white hover:opacity-95 disabled:opacity-60"
          >
            {savingProfile ? "Saving Profile…" : "Save Profile"}
          </button>
        </form>
      </div>

      <div className="lg:col-span-5 space-y-6">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3 text-xs">
          <h3 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
            Account &amp; Session
          </h3>
          <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
            <span className="text-[var(--ink-muted)]">Student ID</span>
            <span className="font-medium text-[var(--ink-primary)]">{student.id}</span>
          </div>
          <div className="flex justify-between border-b border-[var(--border-subtle)] pb-2">
            <span className="text-[var(--ink-muted)]">Portal Email</span>
            <span className="font-medium text-[var(--ink-primary)]">{student.email}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--ink-muted)]">Account Stage</span>
            <span className="font-medium text-[var(--ink-primary)]">
              {student.currentStage || "Active"}
            </span>
          </div>
        </div>

        <form
          onSubmit={handlePassSubmit}
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4"
        >
          <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[var(--primary)]">
            <Lock className="h-4 w-4" />
            Security
          </div>
          <h3 className="font-serif text-lg font-semibold text-[var(--ink-primary)]">
            Change Password
          </h3>

          <div>
            <label htmlFor="cur-pass" className="block text-xs font-medium text-[var(--ink-primary)]">
              Current Password
            </label>
            <input
              id="cur-pass"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
            />
          </div>

          <div>
            <label htmlFor="new-pass" className="block text-xs font-medium text-[var(--ink-primary)]">
              New Password
            </label>
            <input
              id="new-pass"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
            />
          </div>

          <div>
            <label htmlFor="conf-pass" className="block text-xs font-medium text-[var(--ink-primary)]">
              Confirm New Password
            </label>
            <input
              id="conf-pass"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--ink-primary)]"
            />
          </div>

          {passError && (
            <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
              {passError}
            </div>
          )}

          <button
            type="submit"
            disabled={savingPass}
            className="min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-surface-muted)] disabled:opacity-60"
          >
            {savingPass ? "Updating…" : "Update Password"}
          </button>
        </form>
      </div>
    </section>
  );
}
