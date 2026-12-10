import { createFileRoute } from "@tanstack/react-router";
import { VisitorReport } from "@/components/VisitorReport";
import { Ambient3DBackdrop } from "@/components/motion";

export const Route = createFileRoute("/visitors")({
  head: () => ({
    meta: [
      { title: "Live Visitor Report – Euro-Bangla Student Helpline" },
      {
        name: "description",
        content: "Public daily visitor and page-view statistics for the Euro-Bangla study in Italy guide, in Asia/Dhaka time.",
      },
      { property: "og:title", content: "Live Visitor Report – Euro-Bangla" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: VisitorsPage,
});

function VisitorsPage() {
  return (
    <div className="relative mx-auto max-w-7xl px-4 py-10 sm:px-6 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="slate" className="-z-10" />
      <VisitorReport
        title="Live Visitor Report"
        description="Aggregate, cookie-free site statistics. Days follow Asia/Dhaka time (UTC+6). Unique visitors are counted once per day; a person who returns on another day is counted again."
      />
    </div>
  );
}
