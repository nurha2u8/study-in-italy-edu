import { createFileRoute } from "@tanstack/react-router";
import { ConsultationForm } from "@/components/Consultation";
import { Ambient3DBackdrop, ScrollReveal } from "@/components/motion";

export const Route = createFileRoute("/consultation")({
  head: () => ({
    meta: [
      { title: "Free study-in-Italy consultation – Euro-Bangla Student Helpline" },
      { name: "description", content: "Request a free consultation with Euro-Bangla Student Helpline for applying to Italian universities: university choice, CIMEA, documents and visa." },
      { property: "og:title", content: "Free consultation for studying in Italy" },
      { property: "og:description", content: "Get free help applying to Italian universities from Euro-Bangla Student Helpline." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => (
    <div className="relative pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      <ScrollReveal>
        <ConsultationForm />
      </ScrollReveal>
    </div>
  ),
});
