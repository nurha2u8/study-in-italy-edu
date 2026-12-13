import { createFileRoute } from "@tanstack/react-router";
import { VisitorReport } from "@/components/VisitorReport";

export const Route = createFileRoute("/visitors")({
  head: () => ({
    meta: [
      { title: "Visitor report (staff) – Euro-Bangla Student Helpline" },
      {
        name: "description",
        content: "Staff report of aggregate daily visitors and page views on the Euro-Bangla study in Italy site, in Asia/Dhaka time.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: VisitorsPage,
});

function VisitorsPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-24 pt-8 sm:px-6 sm:pt-10 lg:px-8">
      <p className="mb-6 max-w-3xl text-sm leading-relaxed text-[var(--muted-foreground)]">
        Staff only. You are seeing this because you are signed in with a staff account. Figures are aggregate counts from
        visitors who accepted analytics cookies; no individual is identified.
      </p>
      <VisitorReport
        title="Live Visitor Report"
        description="Aggregate, cookie-free site statistics. Days follow Asia/Dhaka time (UTC+6). Unique visitors are counted once per day; a person who returns on another day is counted again."
      />
    </div>
  );
}
