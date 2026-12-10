import { queryOptions } from "@tanstack/react-query";
import { PAGE_HERO_DEFAULTS, type PageHeroDefault } from "./page-hero-defaults";
import { DEFAULT_CMS_CONFIG, normalizeCmsConfig, type CmsConfig } from "./cms-store";

export interface D1PreparedLike {
  bind: (...args: unknown[]) => D1PreparedLike;
  run: () => Promise<unknown>;
  first?: <T = Record<string, unknown>>() => Promise<T | null>;
  all?: <T = Record<string, unknown>>() => Promise<{ results?: T[] }>;
}

export interface D1DatabaseLike {
  prepare: (sql: string) => D1PreparedLike;
}

export interface PageConfigRecord {
  route_path: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  cta_label: string;
  cta_href: string;
  video_url: string;
  poster_url: string;
  video_enabled: boolean;
  custom_notice: string;
  is_published: boolean;
  updated_at: number;
}

export interface UniversityOverrideRecord {
  slug: string;
  fee: string;
  english: string;
  cgpa: string;
  portal_url: string;
  dsu_agency: string;
  featured: boolean;
  custom_description: string;
  campus_image: string;
  updated_at: number;
}

export interface DeadlineOverrideRecord {
  id: string;
  university_slug: string;
  call_name: string;
  level: string;
  open_date: string;
  close_date: string;
  fee: string;
  portal_url: string;
  status: string;
  notes: string;
  hidden: boolean;
  updated_at: number;
}

export interface BlogPostRecord {
  slug: string;
  title: string;
  category: string;
  summary: string;
  body_markdown: string;
  cover_image: string;
  reading_time_min: number;
  is_published: boolean;
  updated_at: number;
}

export interface FullCmsSnapshot {
  siteSettings: CmsConfig & {
    communityUrl: string;
    seoTitle: string;
    seoDescription: string;
    maintenanceMode: boolean;
  };
  pageConfigs: Record<string, PageConfigRecord>;
  universityOverrides: Record<string, UniversityOverrideRecord>;
  deadlineOverrides: DeadlineOverrideRecord[];
  blogPosts: BlogPostRecord[];
}

export const DEFAULT_FULL_CMS_SNAPSHOT: FullCmsSnapshot = {
  siteSettings: {
    ...DEFAULT_CMS_CONFIG,
    communityUrl: "https://www.facebook.com/groups/eurobangla",
    seoTitle: "Study in Italy – Admissions & Scholarships | Euro-Bangla",
    seoDescription:
      "Comprehensive guide to 47+ Italian public universities, live admission deadlines, DSU scholarships, CEnT-S tracker, CIMEA and visa.",
    maintenanceMode: false,
  },
  pageConfigs: {},
  universityOverrides: {},
  deadlineOverrides: [
    {
      id: "exclude-messina-1st-call",
      university_slug: "messina",
      call_name: "1st Call",
      level: "Bachelor & Master",
      open_date: "2026-12-01",
      close_date: "2026-12-20",
      fee: "40",
      portal_url: "https://international.unime.it/study-us/application-and-admission",
      status: "Open",
      notes: "Excluded: unwanted 1st Call duplicate at Messina",
      hidden: true,
      updated_at: Date.now(),
    },
  ],
  blogPosts: [],
};

export function resolvePageHeroConfig(
  routePath: string,
  pageConfigs?: Record<string, PageConfigRecord>
): PageHeroDefault & {
  videoEnabled: boolean;
  customNotice: string;
  isPublished: boolean;
} {
  const base = PAGE_HERO_DEFAULTS[routePath] ?? PAGE_HERO_DEFAULTS["/"]!;
  const ov = pageConfigs?.[routePath];
  if (!ov) {
    return {
      ...base,
      videoEnabled: true,
      customNotice: "",
      isPublished: true,
    };
  }
  const ctaLabel = ov.cta_label || base.ctaLabel;
  const ctaHref = ov.cta_href || base.ctaHref;
  return {
    ...base,
    eyebrow: ov.eyebrow || base.eyebrow,
    title: ov.title || base.title,
    subtitle: ov.subtitle || base.subtitle,
    ...(ctaLabel !== undefined ? { ctaLabel } : {}),
    ...(ctaHref !== undefined ? { ctaHref } : {}),
    videoUrl: ov.video_url || base.videoUrl,
    posterUrl: ov.poster_url || base.posterUrl,
    videoEnabled: ov.video_enabled,
    customNotice: ov.custom_notice || "",
    isPublished: ov.is_published,
  };
}

export async function ensureAdminCmsTables(db: D1DatabaseLike): Promise<void> {
  const statements = [
    `CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS page_configs (
      route_path TEXT PRIMARY KEY,
      eyebrow TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      subtitle TEXT NOT NULL DEFAULT '',
      cta_label TEXT NOT NULL DEFAULT '',
      cta_href TEXT NOT NULL DEFAULT '',
      video_url TEXT NOT NULL DEFAULT '',
      poster_url TEXT NOT NULL DEFAULT '',
      video_enabled INTEGER NOT NULL DEFAULT 1,
      custom_notice TEXT NOT NULL DEFAULT '',
      is_published INTEGER NOT NULL DEFAULT 1,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS university_overrides (
      slug TEXT PRIMARY KEY,
      fee TEXT NOT NULL DEFAULT '',
      english TEXT NOT NULL DEFAULT '',
      cgpa TEXT NOT NULL DEFAULT '',
      portal_url TEXT NOT NULL DEFAULT '',
      dsu_agency TEXT NOT NULL DEFAULT '',
      featured INTEGER NOT NULL DEFAULT 0,
      custom_description TEXT NOT NULL DEFAULT '',
      campus_image TEXT NOT NULL DEFAULT '',
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS deadline_overrides (
      id TEXT PRIMARY KEY,
      university_slug TEXT NOT NULL,
      call_name TEXT NOT NULL,
      level TEXT NOT NULL DEFAULT '',
      open_date TEXT NOT NULL DEFAULT '',
      close_date TEXT NOT NULL DEFAULT '',
      fee TEXT NOT NULL DEFAULT '',
      portal_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Open',
      notes TEXT NOT NULL DEFAULT '',
      hidden INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS blog_posts (
      slug TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Admissions 2026/27',
      summary TEXT NOT NULL DEFAULT '',
      body_markdown TEXT NOT NULL DEFAULT '',
      cover_image TEXT NOT NULL DEFAULT '/media/blog-featured-guide.jpg',
      reading_time_min INTEGER NOT NULL DEFAULT 5,
      is_published INTEGER NOT NULL DEFAULT 1,
      updated_at INTEGER NOT NULL
    )`,
  ];

  for (const sql of statements) {
    await db.prepare(sql).run();
  }
}

export async function readFullCmsSnapshot(
  db: D1DatabaseLike | null | undefined,
  includeUnpublished = false
): Promise<FullCmsSnapshot> {
  if (!db) return DEFAULT_FULL_CMS_SNAPSHOT;

  try {
    await ensureAdminCmsTables(db);

    let siteSettings = { ...DEFAULT_FULL_CMS_SNAPSHOT.siteSettings };
    const settingsStmt = db.prepare("SELECT value_json FROM site_settings WHERE key = 'global'");
    const settingsRow = typeof settingsStmt.first === "function"
      ? await settingsStmt.first<{ value_json: string }>()
      : null;
    if (settingsRow?.value_json) {
      try {
        const parsed = JSON.parse(settingsRow.value_json);
        const normalized = normalizeCmsConfig(parsed);
        siteSettings = {
          ...normalized,
          communityUrl: String(parsed?.communityUrl || DEFAULT_FULL_CMS_SNAPSHOT.siteSettings.communityUrl),
          seoTitle: String(parsed?.seoTitle || DEFAULT_FULL_CMS_SNAPSHOT.siteSettings.seoTitle),
          seoDescription: String(parsed?.seoDescription || DEFAULT_FULL_CMS_SNAPSHOT.siteSettings.seoDescription),
          maintenanceMode: Boolean(parsed?.maintenanceMode),
        };
      } catch {
        // fallback to defaults
      }
    }

    const pageConfigs: Record<string, PageConfigRecord> = {};
    const pcStmt = db.prepare("SELECT * FROM page_configs");
    const pcRows = typeof pcStmt.all === "function" ? (await pcStmt.all<any>()).results || [] : [];
    for (const r of pcRows) {
      if (!r?.route_path) continue;
      pageConfigs[String(r.route_path)] = {
        route_path: String(r.route_path),
        eyebrow: String(r.eyebrow || ""),
        title: String(r.title || ""),
        subtitle: String(r.subtitle || ""),
        cta_label: String(r.cta_label || ""),
        cta_href: String(r.cta_href || ""),
        video_url: String(r.video_url || ""),
        poster_url: String(r.poster_url || ""),
        video_enabled: Number(r.video_enabled ?? 1) !== 0,
        custom_notice: String(r.custom_notice || ""),
        is_published: Number(r.is_published ?? 1) !== 0,
        updated_at: Number(r.updated_at || 0),
      };
    }

    const universityOverrides: Record<string, UniversityOverrideRecord> = {};
    const uoStmt = db.prepare("SELECT * FROM university_overrides");
    const uoRows = typeof uoStmt.all === "function" ? (await uoStmt.all<any>()).results || [] : [];
    for (const r of uoRows) {
      if (!r?.slug) continue;
      universityOverrides[String(r.slug)] = {
        slug: String(r.slug),
        fee: String(r.fee || ""),
        english: String(r.english || ""),
        cgpa: String(r.cgpa || ""),
        portal_url: String(r.portal_url || ""),
        dsu_agency: String(r.dsu_agency || ""),
        featured: Number(r.featured ?? 0) !== 0,
        custom_description: String(r.custom_description || ""),
        campus_image: String(r.campus_image || ""),
        updated_at: Number(r.updated_at || 0),
      };
    }

    const doStmt = db.prepare("SELECT * FROM deadline_overrides ORDER BY updated_at DESC");
    const doRows = typeof doStmt.all === "function" ? (await doStmt.all<any>()).results || [] : [];
    const deadlineOverrides: DeadlineOverrideRecord[] = doRows.map((r: any) => ({
      id: String(r.id),
      university_slug: String(r.university_slug),
      call_name: String(r.call_name),
      level: String(r.level || ""),
      open_date: String(r.open_date || ""),
      close_date: String(r.close_date || ""),
      fee: String(r.fee || ""),
      portal_url: String(r.portal_url || ""),
      status: String(r.status || "Open"),
      notes: String(r.notes || ""),
      hidden: Number(r.hidden ?? 0) !== 0,
      updated_at: Number(r.updated_at || 0),
    }));

    const bpSql = includeUnpublished
      ? "SELECT * FROM blog_posts ORDER BY updated_at DESC"
      : "SELECT * FROM blog_posts WHERE is_published = 1 ORDER BY updated_at DESC";
    const bpStmt = db.prepare(bpSql);
    const bpRows = typeof bpStmt.all === "function" ? (await bpStmt.all<any>()).results || [] : [];
    const blogPosts: BlogPostRecord[] = bpRows.map((r: any) => ({
      slug: String(r.slug),
      title: String(r.title),
      category: String(r.category || "Admissions 2026/27"),
      summary: String(r.summary || ""),
      body_markdown: String(r.body_markdown || ""),
      cover_image: String(r.cover_image || "/media/blog-featured-guide.jpg"),
      reading_time_min: Number(r.reading_time_min || 5),
      is_published: Number(r.is_published ?? 1) !== 0,
      updated_at: Number(r.updated_at || 0),
    }));

    return {
      siteSettings,
      pageConfigs,
      universityOverrides,
      deadlineOverrides,
      blogPosts,
    };
  } catch {
    return DEFAULT_FULL_CMS_SNAPSHOT;
  }
}

export async function fetchFullCmsSnapshot(): Promise<FullCmsSnapshot> {
  if (typeof window === "undefined") return DEFAULT_FULL_CMS_SNAPSHOT;
  try {
    const res = await fetch("/api/cms/full");
    if (!res.ok) return DEFAULT_FULL_CMS_SNAPSHOT;
    const data = (await res.json()) as { ok?: boolean; snapshot?: FullCmsSnapshot };
    return data?.snapshot ?? DEFAULT_FULL_CMS_SNAPSHOT;
  } catch {
    return DEFAULT_FULL_CMS_SNAPSHOT;
  }
}

export const fullCmsQuery = queryOptions({
  queryKey: ["cms-full"],
  queryFn: fetchFullCmsSnapshot,
  staleTime: 30_000,
  initialData: DEFAULT_FULL_CMS_SNAPSHOT,
});
