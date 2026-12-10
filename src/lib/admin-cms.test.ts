import { describe, expect, it } from "vitest";
import { resolvePageHeroConfig, DEFAULT_FULL_CMS_SNAPSHOT } from "./admin-cms";
import { ALL_MANAGED_ROUTES } from "./page-hero-defaults";
import { handleAdminCmsApiRequest } from "./admin-api";

function createMockCmsDb() {
  const store = {
    site_settings: new Map<string, string>(),
    page_configs: new Map<string, any>(),
  };

  return {
    prepare(sql: string) {
      let args: unknown[] = [];
      return {
        bind(...b: unknown[]) {
          args = b;
          return this;
        },
        async run() {
          if (sql.includes("INSERT INTO page_configs")) {
            store.page_configs.set(String(args[0]), {
              route_path: args[0],
              eyebrow: args[1],
              title: args[2],
              subtitle: args[3],
              cta_label: args[4],
              cta_href: args[5],
              video_url: args[6],
              poster_url: args[7],
              video_enabled: args[8],
              custom_notice: args[9],
              is_published: args[10],
              updated_at: args[11],
            });
          } else if (sql.includes("DELETE FROM page_configs")) {
            store.page_configs.delete(String(args[0]));
          }
          return { success: true };
        },
        async first<T>() {
          if (sql.includes("FROM site_settings")) return null;
          if (sql.includes("COUNT(*)")) return { cnt: 0 } as T;
          return null;
        },
        async all<T>() {
          if (sql.includes("FROM page_configs")) {
            return { results: [...store.page_configs.values()] as T[] };
          }
          return { results: [] as T[] };
        },
      };
    },
  };
}

describe("admin-cms & page-hero-defaults", () => {
  it("provides a valid videoUrl and posterUrl for every managed route", () => {
    expect(ALL_MANAGED_ROUTES.length).toBeGreaterThanOrEqual(25);
    for (const r of ALL_MANAGED_ROUTES) {
      expect(r.videoUrl).toMatch(/^\/media\/.*\.mp4$/);
      expect(r.posterUrl).toMatch(/^\/media\/.*\.(jpg|webp)$/);
    }
  });

  it("merges D1 page_configs overrides over defaults and falls back cleanly", () => {
    const def = resolvePageHeroConfig("/deadlines", DEFAULT_FULL_CMS_SNAPSHOT.pageConfigs);
    expect(def.title).toContain("Deadlines");
    expect(def.videoEnabled).toBe(true);

    const overridden = resolvePageHeroConfig("/deadlines", {
      "/deadlines": {
        route_path: "/deadlines",
        eyebrow: "Custom Eyebrow",
        title: "Custom Deadlines Title",
        subtitle: "Custom Subtitle",
        cta_label: "Apply Now",
        cta_href: "/consultation",
        video_url: "/media/home-hero-loop.mp4",
        poster_url: "/media/home-hero-poster.jpg",
        video_enabled: false,
        custom_notice: "Notice",
        is_published: true,
        updated_at: 123,
      },
    });
    expect(overridden.title).toBe("Custom Deadlines Title");
    expect(overridden.videoEnabled).toBe(false);
    expect(overridden.videoUrl).toBe("/media/home-hero-loop.mp4");
  });

  it("enforces timing-safe admin auth on /api/admin/* and persists page configs", async () => {
    const db = createMockCmsDb();

    const unauth = await handleAdminCmsApiRequest(
      new Request("https://it.alii.uk/api/admin/overview"),
      { DB: db, ADMIN_TOKEN: "secret-admin-xyz" }
    );
    expect(unauth.status).toBe(401);

    const saveRes = await handleAdminCmsApiRequest(
      new Request("https://it.alii.uk/api/admin/page-configs", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer secret-admin-xyz",
          Origin: "https://it.alii.uk",
        },
        body: JSON.stringify({
          route_path: "/deadlines",
          title: "Updated Live Title",
          video_url: "/media/home-hero-loop.mp4",
        }),
      }),
      { DB: db, ADMIN_TOKEN: "secret-admin-xyz" }
    );
    expect(saveRes.status).toBe(200);

    const publicRes = await handleAdminCmsApiRequest(
      new Request("https://it.alii.uk/api/cms/full"),
      { DB: db }
    );
    expect(publicRes.status).toBe(200);
    const pubJson = (await publicRes.json()) as any;
    expect(pubJson.snapshot.pageConfigs["/deadlines"].title).toBe("Updated Live Title");
  });
});
