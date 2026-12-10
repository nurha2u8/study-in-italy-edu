import { queryOptions } from "@tanstack/react-query";
import { BRAND } from "@/data/brand";

export interface CmsBranding {
  agencyName: string;
  tagline: string;
  whatsappNumber: string;
  supportEmail: string;
  officeAddress: string;
  eurToBdtRate: number;
}

export interface CmsAnnouncementBar {
  enabled: boolean;
  badge: string;
  message: string;
  linkText: string;
  linkUrl: string;
}

export interface CmsHeroStat {
  label: string;
  value: string;
}

export interface CmsHomepageHero {
  badgeText: string;
  headline: string;
  subheadline: string;
  primaryCtaText: string;
  secondaryCtaText: string;
  stats: CmsHeroStat[];
}

export interface CmsStudentPortalNotice {
  enabled: boolean;
  type: "info" | "warning" | "success";
  title: string;
  message: string;
  updatedAt: string;
}

export interface CmsFeePackage {
  id: string;
  name: string;
  degreeLevel: "Bachelor" | "Master" | "Other";
  totalFeeBdt: number;
  defaultInstallments: number;
  description: string;
}

export interface CmsCustomDeadline {
  id: string;
  university: string;
  programme: string;
  degreeLevel: string;
  intake: string;
  deadlineDate: string;
  applicationFee: string;
  region: string;
  status: "Open" | "Closing Soon" | "Closed";
  featured: boolean;
  notes: string;
}

export interface CmsConfig {
  branding: CmsBranding;
  announcementBar: CmsAnnouncementBar;
  homepageHero: CmsHomepageHero;
  studentPortalNotice: CmsStudentPortalNotice;
  feePackages: CmsFeePackage[];
  customDeadlines: CmsCustomDeadline[];
  showPublicVisitorCounter: boolean;
}

export const DEFAULT_CMS_CONFIG: CmsConfig = {
  branding: {
    agencyName: BRAND.name,
    tagline: BRAND.tagline,
    whatsappNumber: BRAND.whatsapp,
    supportEmail: BRAND.email,
    officeAddress: BRAND.offices,
    eurToBdtRate: 135,
  },
  announcementBar: {
    enabled: true,
    badge: "2026/2027 INTAKE",
    message: "Explore Italian university application rounds and regional scholarship guidance.",
    linkText: "Explore Deadlines",
    linkUrl: "/deadlines",
  },
  homepageHero: {
    badgeText: "Official Admissions Portal · A.Y. 2026/27 – 2027/28",
    headline: "Your Trusted Pathway to Study in Italy, Step by Step.",
    subheadline:
      "Explore 47 public universities, verified English-taught programmes, live admission deadlines, up to 100% DSU tuition waiver & annual stipend (based on regional ISEE eligibility), CIMEA and DOV equivalence, and mandatory consular visa guidance — all in one unified portal.",
    primaryCtaText: "Book Free Consultation",
    secondaryCtaText: "Chat on WhatsApp",
    stats: [
      { label: "Public Universities", value: "47" },
      { label: "Student Cities", value: "40+" },
      { label: "Regional DSU Portals", value: "16" },
      { label: "English Programmes", value: "720+" },
    ],
  },
  studentPortalNotice: {
    enabled: false,
    type: "info",
    title: "",
    message: "",
    updatedAt: "",
  },
  feePackages: [
    {
      id: "pkg-bachelor-2026",
      name: "Bachelor Complete Admissions Package",
      degreeLevel: "Bachelor",
      totalFeeBdt: 100000,
      defaultInstallments: 2,
      description: "Full 12-year credential evaluation, TOLC/CEnT-S guidance, Universitaly pre-enrollment & student visa file.",
    },
    {
      id: "pkg-master-2026",
      name: "Master Full Admissions & DSU Package",
      degreeLevel: "Master",
      totalFeeBdt: 150000,
      defaultInstallments: 2,
      description: "Up to 5 public university applications, CIMEA/DOV coordination, DSU 100% scholarship filing & Dhaka Embassy visa preparation.",
    },
    {
      id: "pkg-cimea-dov",
      name: "CIMEA / DOV Legalisation Only",
      degreeLevel: "Other",
      totalFeeBdt: 35000,
      defaultInstallments: 1,
      description: "Standalone credential verification, CIMEA Statement of Comparability & consular document legalisation.",
    },
  ],
  customDeadlines: [],
  showPublicVisitorCounter: true,
};

export function normalizeCmsConfig(raw: any): CmsConfig {
  const src = raw && typeof raw === "object" ? raw : {};

  const rawBrand = src.branding && typeof src.branding === "object" ? src.branding : {};
  const branding: CmsBranding = {
    agencyName: String(rawBrand.agencyName || DEFAULT_CMS_CONFIG.branding.agencyName),
    tagline: String(rawBrand.tagline || DEFAULT_CMS_CONFIG.branding.tagline),
    whatsappNumber: String(rawBrand.whatsappNumber || DEFAULT_CMS_CONFIG.branding.whatsappNumber),
    supportEmail: String(rawBrand.supportEmail || DEFAULT_CMS_CONFIG.branding.supportEmail),
    officeAddress: String(rawBrand.officeAddress || DEFAULT_CMS_CONFIG.branding.officeAddress),
    eurToBdtRate: Number(rawBrand.eurToBdtRate) > 0 ? Number(rawBrand.eurToBdtRate) : DEFAULT_CMS_CONFIG.branding.eurToBdtRate,
  };

  const rawBar = src.announcementBar && typeof src.announcementBar === "object" ? src.announcementBar : {};
  const announcementBar: CmsAnnouncementBar = {
    enabled: typeof rawBar.enabled === "boolean" ? rawBar.enabled : DEFAULT_CMS_CONFIG.announcementBar.enabled,
    badge: String(rawBar.badge ?? DEFAULT_CMS_CONFIG.announcementBar.badge),
    message: String(rawBar.message ?? DEFAULT_CMS_CONFIG.announcementBar.message),
    linkText: String(rawBar.linkText ?? DEFAULT_CMS_CONFIG.announcementBar.linkText),
    linkUrl: String(rawBar.linkUrl ?? DEFAULT_CMS_CONFIG.announcementBar.linkUrl),
  };

  const rawHero = src.homepageHero && typeof src.homepageHero === "object" ? src.homepageHero : {};
  const rawStats = Array.isArray(rawHero.stats) && rawHero.stats.length > 0 ? rawHero.stats : DEFAULT_CMS_CONFIG.homepageHero.stats;
  const homepageHero: CmsHomepageHero = {
    badgeText: String(rawHero.badgeText ?? DEFAULT_CMS_CONFIG.homepageHero.badgeText),
    headline: String(rawHero.headline ?? DEFAULT_CMS_CONFIG.homepageHero.headline),
    subheadline: String(rawHero.subheadline ?? DEFAULT_CMS_CONFIG.homepageHero.subheadline),
    primaryCtaText: String(rawHero.primaryCtaText ?? DEFAULT_CMS_CONFIG.homepageHero.primaryCtaText),
    secondaryCtaText: String(rawHero.secondaryCtaText ?? DEFAULT_CMS_CONFIG.homepageHero.secondaryCtaText),
    stats: rawStats.map((st: any, idx: number) => ({
      label: String(st?.label ?? DEFAULT_CMS_CONFIG.homepageHero.stats[idx]?.label ?? "Metric"),
      value: String(st?.value ?? DEFAULT_CMS_CONFIG.homepageHero.stats[idx]?.value ?? "0"),
    })),
  };

  const rawNotice = src.studentPortalNotice && typeof src.studentPortalNotice === "object" ? src.studentPortalNotice : {};
  const noticeType = rawNotice.type === "warning" || rawNotice.type === "success" ? rawNotice.type : "info";
  const studentPortalNotice: CmsStudentPortalNotice = {
    enabled: Boolean(rawNotice.enabled),
    type: noticeType,
    title: String(rawNotice.title || ""),
    message: String(rawNotice.message || ""),
    updatedAt: String(rawNotice.updatedAt || ""),
  };

  const feePackages: CmsFeePackage[] = Array.isArray(src.feePackages) && src.feePackages.length > 0
    ? src.feePackages.map((p: any, idx: number) => ({
        id: String(p?.id || `pkg-${idx + 1}`),
        name: String(p?.name || "Package"),
        degreeLevel: p?.degreeLevel === "Bachelor" || p?.degreeLevel === "Master" ? p.degreeLevel : "Other",
        totalFeeBdt: Number(p?.totalFeeBdt) || 0,
        defaultInstallments: Number(p?.defaultInstallments) || 1,
        description: String(p?.description || ""),
      }))
    : DEFAULT_CMS_CONFIG.feePackages;

  const customDeadlines: CmsCustomDeadline[] = Array.isArray(src.customDeadlines)
    ? src.customDeadlines.map((d: any, idx: number) => ({
        id: String(d?.id || `dl-${idx + 1}`),
        university: String(d?.university || ""),
        programme: String(d?.programme || ""),
        degreeLevel: String(d?.degreeLevel || "Master"),
        intake: String(d?.intake || "2026/2027"),
        deadlineDate: String(d?.deadlineDate || ""),
        applicationFee: String(d?.applicationFee || "Free"),
        region: String(d?.region || ""),
        status: d?.status === "Closing Soon" || d?.status === "Closed" ? d.status : "Open",
        featured: Boolean(d?.featured),
        notes: String(d?.notes || ""),
      }))
    : [];

  return {
    branding,
    announcementBar,
    homepageHero,
    studentPortalNotice,
    feePackages,
    customDeadlines,
    showPublicVisitorCounter:
      typeof src.showPublicVisitorCounter === "boolean"
        ? src.showPublicVisitorCounter
        : DEFAULT_CMS_CONFIG.showPublicVisitorCounter,
  };
}

export function buildWhatsappUrl(whatsappNumber: string, text?: string): string {
  const digits = (whatsappNumber || BRAND.whatsapp).replace(/[^0-9]/g, "");
  const fallbackDigits = BRAND.whatsapp.replace(/[^0-9]/g, "");
  const base = `https://wa.me/${digits || fallbackDigits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

export async function fetchCmsConfig(): Promise<CmsConfig> {
  if (typeof window === "undefined") {
    return DEFAULT_CMS_CONFIG;
  }
  try {
    const res = await fetch("/api/cms/config");
    if (!res.ok) return DEFAULT_CMS_CONFIG;
    const data = (await res.json()) as { ok?: boolean; config?: CmsConfig };
    if (data && data.config) {
      return normalizeCmsConfig(data.config);
    }
    return DEFAULT_CMS_CONFIG;
  } catch {
    return DEFAULT_CMS_CONFIG;
  }
}

export const cmsConfigQuery = queryOptions({
  queryKey: ["cms-config"],
  queryFn: fetchCmsConfig,
  staleTime: 60_000,
  initialData: DEFAULT_CMS_CONFIG,
});
