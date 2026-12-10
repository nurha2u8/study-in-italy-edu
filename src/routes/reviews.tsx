import { reviewSubmissionSchema } from "@/lib/submission-schemas";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { reviewsQuery } from "@/lib/scholarships";
import { submitReview } from "@/lib/submissions.functions";
import { Tilt3DCard, Ambient3DBackdrop, DepthSection, ScrollReveal } from "@/components/motion";

export const Route = createFileRoute("/reviews")({
  head: () => ({
    meta: [
      { title: "Student reviews – Euro-Bangla Student Helpline" },
      { name: "description", content: "Read and write reviews from students using Euro-Bangla Student Helpline to study in Italy." },
      { property: "og:title", content: "Student reviews" },
      { property: "og:description", content: "What students say about Euro-Bangla Student Helpline." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(reviewsQuery),
  component: Page,
});

const Stars = ({ n }: { n: number }) => <span className="text-gold">{"★".repeat(n)}<span className="text-border">{"★".repeat(5 - n)}</span></span>;

function Page() {
  const { data } = useSuspenseQuery(reviewsQuery);
  const qc = useQueryClient();
  const [f, setF] = useState({ name: "", country: "", rating: 5, comment: "" });
  const [hpWebsite, setHpWebsite] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const avg = data.length ? data.reduce((a, r) => a + r.rating, 0) / data.length : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = reviewSubmissionSchema.safeParse({ ...f, hp_website: hpWebsite });
    if (!validation.success) return setMsg(validation.error.issues[0]?.message ?? "Please check your details.");
    setBusy(true);
    setMsg("");

    try {
      const res = await submitReview({
        data: {
          name: f.name.trim(),
          country: f.country.trim() || undefined,
          rating: f.rating,
          comment: f.comment.trim(),
          hp_website: hpWebsite,
        },
      });

      setBusy(false);
      if (!res.success) {
        return setMsg(res.error || "Could not save your review. Please try again.");
      }

      setF({ name: "", country: "", rating: 5, comment: "" });
      setHpWebsite("");
      setMsg("Thank you for your review! It has been posted.");
      qc.invalidateQueries({ queryKey: ["reviews"] });
    } catch (err) {
      setBusy(false);
      setMsg(err instanceof Error ? err.message : "Could not post review. Please check the fields and try again.");
    }
  };

  return (
    <div className="relative mx-auto max-w-4xl px-4 py-12 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      <DepthSection>
        <h1 className="text-4xl font-bold">Student reviews</h1>
        <p className="mt-2 text-muted-foreground">{data.length ? <><Stars n={Math.round(avg)} /> {avg.toFixed(1)} / 5 from {data.length} reviews</> : "Be the first to review the site."}</p>
      </DepthSection>

      <form onSubmit={submit} className="luxury-glass-card mt-8 grid gap-3 rounded-3xl p-5 md:grid-cols-2">
        <input required maxLength={60} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Your name" className="rounded-lg border bg-background px-3 py-2" />
        <input maxLength={60} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} placeholder="Country (optional)" className="rounded-lg border bg-background px-3 py-2" />
        
        {/* Anti-bot Honeypot field (hidden from normal users) */}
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

        <div className="flex items-center gap-1 md:col-span-2" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button type="button" key={n} onClick={() => setF({ ...f, rating: n })} aria-label={`${n} stars`} className={`text-3xl ${n <= f.rating ? "text-gold" : "text-border"}`}>★</button>
          ))}
        </div>
        <textarea required minLength={5} maxLength={1000} value={f.comment} onChange={(e) => setF({ ...f, comment: e.target.value })} placeholder="How did this site help you?" rows={4} className="rounded-lg border bg-background px-3 py-2 md:col-span-2" />
        <button disabled={busy} className="rounded-full bg-primary px-5 py-2 font-semibold text-primary-foreground md:w-fit">{busy ? "Sending…" : "Post review"}</button>
        {msg && <p className="self-center text-sm text-muted-foreground">{msg}</p>}
      </form>

      <ScrollReveal>
      <div className="mt-8 grid gap-4">
        {data.map((r) => (
          <Tilt3DCard key={r.id} maxTilt={3.5} elevation="sm" className="p-5">
            <div className="flex items-center justify-between">
              <p className="font-semibold">{r.name}{r.country ? <span className="font-normal text-muted-foreground"> · {r.country}</span> : null}</p>
              <Stars n={r.rating} />
            </div>
            <p className="mt-2 whitespace-pre-line text-sm">{r.comment}</p>
            <p className="mt-1 text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("en-GB")}</p>
          </Tilt3DCard>
        ))}
      </div>
      </ScrollReveal>
    </div>
  );
}
