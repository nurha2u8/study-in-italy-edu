import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/deadline")({
  beforeLoad: () => {
    throw redirect({ to: "/deadlines" });
  },
});
