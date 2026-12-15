import type { ReactNode } from "react";
import { describe, it, expect, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DEFAULT_FULL_CMS_SNAPSHOT, fullCmsQuery, type PageConfigRecord } from "@/lib/admin-cms";
import { PAGE_HERO_DEFAULTS } from "@/lib/page-hero-defaults";
import { ROUTE_HERO_MEDIA } from "@/lib/hero-media";
import { PageVideoHero } from "./PageVideoHero";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children, ...rest }: { to: string; children: ReactNode }) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}));

function renderHero(
  props: Parameters<typeof PageVideoHero>[0],
  pageConfigs: Record<string, PageConfigRecord> = {},
) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryData(fullCmsQuery.queryKey, { ...DEFAULT_FULL_CMS_SNAPSHOT, pageConfigs });
  return render(
    <QueryClientProvider client={client}>
      <PageVideoHero {...props} />
    </QueryClientProvider>,
  );
}

const override = (patch: Partial<PageConfigRecord>): PageConfigRecord => ({
  route_path: "/reviews",
  eyebrow: "",
  title: "",
  subtitle: "",
  cta_label: "",
  cta_href: "",
  video_url: "",
  poster_url: "",
  video_enabled: true,
  custom_notice: "",
  is_published: true,
  updated_at: 0,
  ...patch,
});

describe("PageVideoHero (daylight page header)", () => {
  it("renders the default copy as the page H1, with breadcrumb and quiet CTA on a daylight surface", () => {
    const d = PAGE_HERO_DEFAULTS["/reviews"]!;
    const { container } = renderHero({ routePath: "/reviews" });

    const heading = screen.getByRole("heading", { level: 1, name: d.title });
    expect(heading.id).toBe("page-header-title");
    expect(screen.getByText(d.eyebrow)).toBeTruthy();
    expect(screen.getByText(d.subtitle)).toBeTruthy();

    const crumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(crumb.querySelector('a[href="/"]')?.textContent).toBe("Home");
    expect(crumb.querySelector('[aria-current="page"]')?.textContent).toBe(d.label);

    expect(screen.getByRole("link", { name: d.ctaLabel! }).getAttribute("href")).toBe(d.ctaHref);
    expect(container.innerHTML).not.toContain("#111827");
  });

  it("fills one card with the route's own decorative photo, layers the text over it and starts no video for a photo route", () => {
    const { container } = renderHero({ routePath: "/finder" });
    const card = container.querySelector(".hero-card")!;
    const media = card.querySelector(".hero-card__media")!;
    expect(media.getAttribute("aria-hidden")).toBe("true");
    expect(media.className).toContain("absolute inset-0");
    const img = media.querySelector("img")!;
    expect(img.getAttribute("alt")).toBe("");
    expect(img.getAttribute("src")).toBe(ROUTE_HERO_MEDIA["/finder"]!.image);
    expect(img.className).toContain("object-cover");
    expect(card.querySelector(".hero-scrim")).toBeTruthy();
    // The heading sits in the content layer of the same card, above the media.
    expect(card.querySelector(".hero-card__content h1")).toBeTruthy();
    expect(card.querySelector("video")).toBeNull();
  });

  it("applies CMS overrides for copy, poster, CTA and notice", () => {
    const { container } = renderHero(
      { routePath: "/reviews", headingAs: "h1" },
      {
        "/reviews": override({
          eyebrow: "CMS eyebrow",
          title: "CMS title",
          subtitle: "CMS subtitle",
          cta_label: "CMS action",
          cta_href: "/finder",
          poster_url: "/media/cms-poster.webp",
          custom_notice: "Applications pause on Friday.",
        }),
      },
    );
    expect(screen.getByRole("heading", { level: 1, name: "CMS title" })).toBeTruthy();
    expect(screen.getByText("CMS eyebrow")).toBeTruthy();
    expect(screen.getByText("CMS subtitle")).toBeTruthy();
    expect(screen.getByRole("note").textContent).toBe("Applications pause on Friday.");
    expect(screen.getByRole("link", { name: "CMS action" }).getAttribute("href")).toBe("/finder");
    expect(container.querySelector(".hero-card__media img")?.getAttribute("src")).toBe("/media/cms-poster.webp");
  });

  it("shows only the notice when the page is unpublished", () => {
    renderHero(
      { routePath: "/reviews" },
      { "/reviews": override({ is_published: false, custom_notice: "Back soon." }) },
    );
    expect(screen.getByText("Back soon.")).toBeTruthy();
    expect(screen.queryByRole("heading")).toBeNull();
  });

  it("keeps the breadcrumb on legal pages and replaces the CTA with children", () => {
    renderHero({ routePath: "/terms" });
    const crumb = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(crumb.querySelector('[aria-current="page"]')?.textContent).toBe("Terms & Conditions");
    cleanup();

    const d = PAGE_HERO_DEFAULTS["/reviews"]!;
    renderHero({ routePath: "/reviews", children: <span>extra</span> });
    expect(screen.getByText("extra")).toBeTruthy();
    expect(screen.queryByRole("link", { name: d.ctaLabel! })).toBeNull();
  });
});

describe("secondary pages under the global header", () => {
  // The header renders each of these pages' H1, so their bodies must start at H2.
  const pages = [
    "cents-seat-tracker", "checklist", "consultation", "cost-calculator", "deadlines", "eligibility", "erasmus", "finder", "login",
    "map", "privacy-policy", "reviews", "scholarships", "student", "subjects", "terms", "visitors",
  ];
  it.each(pages)("%s has no second H1 in its body", (page) => {
    const source = readFileSync(resolve(__dirname, `../routes/${page}.tsx`), "utf8");
    expect(source).not.toMatch(/<h1[\s>]/);
  });
});
