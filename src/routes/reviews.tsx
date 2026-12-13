import { reviewSubmissionSchema } from "@/lib/submission-schemas";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";
import { reviewsQuery } from "@/lib/scholarships";
import { submitReview } from "@/lib/submissions.functions";

export const Route = createFileRoute("/reviews")({
  head: () => ({
    meta: [
      { title: "Student reviews and stories – Euro-Bangla Student Helpline" },
      {
        name: "description",
        content:
          "Experiences shared by students who used Euro-Bangla Student Helpline, published in their own words. How we publish reviews, and how to share yours.",
      },
      { property: "og:title", content: "Student reviews and stories" },
      { property: "og:description", content: "Students' own words about using Euro-Bangla Student Helpline." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(reviewsQuery),
  component: Page,
});

const PRINCIPLES = [
  { title: "In their own words", body: "We publish a review as the student wrote it and do not rewrite what someone said. Reviews containing links are not accepted." },
  { title: "Only what they chose to share", body: "A name and a country as the student gave them. Never documents, phone numbers or private records." },
  { title: "Read before publishing", body: "Every review is checked by a member of our team. It stays private until it is approved, and a rejected review is never shown." },
  { title: "No outcomes we cannot show", body: "We do not add admissions, scholarships or visas to a review, and we publish no success rates." },
];

function Page() {
  const { data } = useSuspenseQuery(reviewsQuery);
  const reviews = [...data].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6 sm:pt-10 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-base leading-relaxed text-[var(--foreground)]">
          Applying to an Italian university takes months: choosing programmes, preparing documents, pre-enrolment, the visa and
          arriving. This page is for the experiences of students who went through it with our help — told by them.
        </p>
      </div>

      <section aria-labelledby="stories-heading" className="mt-10">
        <h2 id="stories-heading" className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)]">
          Student reviews
        </h2>
        {reviews.length === 0 ? (
          <div className="mt-5 grid gap-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-6 sm:p-8 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]" data-testid="reviews-empty">
            <div>
              <p className="font-display text-xl font-extrabold text-[var(--foreground)]">No student reviews are published here yet.</p>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
                We would rather show nothing than show stories we cannot stand behind. When students share their experience,
                it will appear on this page in their own words.
              </p>
            </div>
            <div className="text-sm leading-relaxed text-[var(--foreground)]">
              <p className="font-semibold">Looking for what the journey involves?</p>
              <ul className="mt-2 space-y-1.5">
                <li><Link to="/eligibility" className="font-semibold text-[var(--primary-text)] underline underline-offset-4">Who decides what, and the steps</Link></li>
                <li><Link to="/checklist" className="font-semibold text-[var(--primary-text)] underline underline-offset-4">Documents, stage by stage</Link></li>
                <li><Link to="/consultation" className="font-semibold text-[var(--primary-text)] underline underline-offset-4">Talk to an adviser</Link></li>
              </ul>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm text-[var(--muted-foreground)]" data-testid="reviews-summary">
              {reviews.length} {reviews.length === 1 ? "review" : "reviews"}, newest first. Ratings are each student&apos;s own.
            </p>
            <ol className="mt-6 space-y-6" data-testid="reviews-list">
              {reviews.map((r) => (
                <li key={r.id} className="border-l-2 border-[var(--primary)] pl-5 sm:pl-7">
                  <figure>
                    <blockquote className="max-w-3xl whitespace-pre-line break-words font-display text-lg leading-relaxed text-[var(--foreground)] sm:text-xl">
                      “{r.comment}”
                    </blockquote>
                    <figcaption className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                      <span className="font-bold text-[var(--foreground)]">{r.name}</span>
                      {r.country && <span className="text-[var(--muted-foreground)]">{r.country}</span>}
                      <time dateTime={r.created_at} className="text-[var(--muted-foreground)]">
                        {new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
                      </time>
                      <span className="text-[var(--muted-foreground)]">Rated {r.rating} of 5</span>
                    </figcaption>
                    <p className="mt-2 text-xs text-[var(--muted-foreground)]">In the student&apos;s own words — not independently verified.</p>
                  </figure>
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      <section aria-labelledby="principles-heading" className="mt-14 border-t border-[var(--border-subtle)] pt-10">
        <h2 id="principles-heading" className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)]">How we publish reviews</h2>
        <dl className="mt-5 grid gap-6 md:grid-cols-2">
          {PRINCIPLES.map((p) => (
            <div key={p.title}>
              <dt className="text-base font-bold text-[var(--foreground)]">{p.title}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-[var(--muted-foreground)]">{p.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <ReviewForm />
    </div>
  );
}

function ReviewForm() {
  const uid = useId();
  const qc = useQueryClient();
  const [f, setF] = useState({ name: "", country: "", rating: 5, comment: "" });
  const [hpWebsite, setHpWebsite] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = reviewSubmissionSchema.safeParse({ ...f, hp_website: hpWebsite });
    if (!validation.success) {
      const field = validation.error.issues[0]?.path[0];
      const text =
        field === "name"
          ? "Enter the name to show with your review (at least 2 characters)."
          : field === "comment"
            ? "Write at least 5 characters in your review."
            : "Please check your details.";
      setStatus({ ok: false, text });
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const res = await submitReview({
        data: { name: f.name.trim(), country: f.country.trim() || undefined, rating: f.rating, comment: f.comment.trim(), hp_website: hpWebsite },
      });
      if (!res.success) {
        setStatus({ ok: false, text: res.error || "We could not send your review. Please try again later." });
        return;
      }
      setF({ name: "", country: "", rating: 5, comment: "" });
      setHpWebsite("");
      setStatus({ ok: true, text: "Thank you. Your review has been sent. It will appear here only after a member of our team approves it." });
      void qc.invalidateQueries({ queryKey: ["reviews"] });
    } catch {
      setStatus({ ok: false, text: "We could not send your review. Please try again later." });
    } finally {
      setBusy(false);
    }
  };

  const inputCls = "min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3.5 text-base text-[var(--foreground)] sm:text-sm";

  return (
    <section aria-labelledby="share-heading" className="mt-14 border-t border-[var(--border-subtle)] pt-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div>
          <h2 id="share-heading" className="font-display text-2xl font-extrabold tracking-[-0.02em] text-[var(--foreground)]">Share your experience</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">
            Used our guidance or spoke with an adviser? Tell other students what helped and what did not. A member of our team
            reads every review first; if approved, your name, country, rating and review are shown publicly on this page.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted-foreground)]">Please do not include phone numbers, links or private details.</p>
        </div>

        <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] p-5 sm:grid-cols-2 sm:p-6" data-testid="review-form">
          <input type="text" name="hp_website" value={hpWebsite} onChange={(e) => setHpWebsite(e.target.value)} tabIndex={-1} autoComplete="off" style={{ display: "none" }} aria-hidden="true" />
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-name`} className="text-sm font-semibold text-[var(--foreground)]">Name shown with your review <span className="text-[var(--status-danger-fg)]">*</span></label>
            <input id={`${uid}-name`} required maxLength={60} autoComplete="given-name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-country`} className="text-sm font-semibold text-[var(--foreground)]">Country <span className="font-normal text-[var(--muted-foreground)]">(optional)</span></label>
            <input id={`${uid}-country`} maxLength={60} autoComplete="country-name" value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} className={inputCls} />
          </div>
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-semibold text-[var(--foreground)]">Your rating</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="cursor-pointer">
                  <input type="radio" name={`${uid}-rating`} value={n} checked={f.rating === n} onChange={() => setF({ ...f, rating: n })} className="peer sr-only" />
                  <span className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--border-strong)] bg-[var(--background)] px-3 text-sm font-semibold text-[var(--foreground)] peer-checked:border-[var(--foreground)] peer-checked:bg-[var(--foreground)] peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus-ring)]">
                    {n}
                    <span className="sr-only"> out of 5</span>
                  </span>
                </label>
              ))}
            </div>
            <p className="mt-1.5 text-xs text-[var(--muted-foreground)]">1 is poor, 5 is excellent.</p>
          </fieldset>
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label htmlFor={`${uid}-comment`} className="text-sm font-semibold text-[var(--foreground)]">Your review <span className="text-[var(--status-danger-fg)]">*</span></label>
            <textarea id={`${uid}-comment`} required minLength={5} maxLength={1000} rows={5} value={f.comment} onChange={(e) => setF({ ...f, comment: e.target.value })} className={`${inputCls} py-2.5`} />
            <p className="text-xs text-[var(--muted-foreground)]">{f.comment.length} / 1000 characters</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
            <button type="submit" disabled={busy} aria-busy={busy || undefined} className="inline-flex min-h-12 items-center rounded-xl bg-[var(--primary)] px-6 text-sm font-bold text-white hover:bg-[var(--primary-hover)] disabled:opacity-60">
              {busy ? "Sending…" : "Send review"}
            </button>
          </div>
          <div aria-live="polite" className="sm:col-span-2">
            {status && (
              <p
                role={status.ok ? "status" : "alert"}
                className={`rounded-xl border p-3 text-sm ${status.ok ? "border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-fg)]" : "border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]"}`}
              >
                {status.text}
              </p>
            )}
          </div>
        </form>
      </div>
    </section>
  );
}
