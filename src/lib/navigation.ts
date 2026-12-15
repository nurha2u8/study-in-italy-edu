import {
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Coins,
  Compass,
  FileText,
  Globe2,
  GraduationCap,
  MapPin,
  BookOpen,
  Search,
  Star,
  Wallet,
  Zap,
} from "@/components/Icons";

type IconComponent = typeof Building2;

export interface NavLinkItem {
  to: string;
  label: string;
  /** Marks pages backed by live data (deadlines, seat tracker). */
  live?: boolean;
}

export interface NavPanelItem extends NavLinkItem {
  desc: string;
  icon: IconComponent;
}

export interface NavTabItem extends NavLinkItem {
  icon: IconComponent;
}

/** Desktop primary links, in the order a student plans: find → match → deadline → test. */
export const PRIMARY_NAV: readonly NavLinkItem[] = [
  { to: "/universities", label: "Universities" },
  { to: "/finder", label: "Course finder" },
  { to: "/deadlines", label: "Deadlines", live: true },
  { to: "/cents-seat-tracker", label: "CEnT-S seats", live: true },
];

/**
 * Explore panel groups. Blog routes stay out of navigation (see AGENTS.md):
 * university names in lists link to their guides instead.
 */
export const EXPLORE_GROUPS: readonly { title: string; items: readonly NavPanelItem[] }[] = [
  {
    title: "Plan & apply",
    items: [
      { to: "/eligibility", label: "Eligibility check", desc: "Schooling, GPA and English requirements", icon: CheckCircle2 },
      { to: "/checklist", label: "Application checklist", desc: "Document roadmap from offer to visa", icon: CheckSquare },
      { to: "/guides/declaration-of-value-dov", label: "DOV and CIMEA", desc: "Which recognition you need, and how", icon: FileText },
      { to: "/guides", label: "Admissions & visa guides", desc: "Universitaly, Codice Fiscale, Permesso", icon: BookOpen },
    ],
  },
  {
    title: "Fund your studies",
    items: [
      { to: "/scholarships", label: "DSU scholarships", desc: "Regional tuition waivers and living grants", icon: Coins },
      { to: "/cost-calculator", label: "Cost of living", desc: "Rent, food and transport by city", icon: Wallet },
      { to: "/guides/phd-in-italy", label: "Funded PhD positions", desc: "Salaried doctoral calls and timelines", icon: GraduationCap },
      { to: "/erasmus", label: "Erasmus+ and exchange", desc: "Joint masters and mobility grants", icon: Globe2 },
    ],
  },
  {
    title: "Explore Italy",
    items: [
      { to: "/map", label: "Campus map", desc: "Every public university on one map", icon: MapPin },
      { to: "/cities", label: "Cities", desc: "Student life and rent by city", icon: Building2 },
      { to: "/regions", label: "Regions", desc: "Regions and their DSU agencies", icon: Compass },
      { to: "/subjects", label: "Subjects", desc: "English-taught programmes by field", icon: BookOpen },
      { to: "/reviews", label: "Student reviews", desc: "Experiences from current students", icon: Star },
    ],
  },
];

/** Mobile tab bar: the primary journey; everything else lives behind "More". */
export const MOBILE_TABS: readonly NavTabItem[] = [
  { to: "/universities", label: "Universities", icon: Building2 },
  { to: "/deadlines", label: "Deadlines", icon: Calendar, live: true },
  { to: "/cents-seat-tracker", label: "CEnT-S", icon: Zap, live: true },
  { to: "/finder", label: "Finder", icon: Search },
];

/** True when `path` is the current page or one of its children. "/" only matches itself. */
export function isActivePath(currentPath: string, path: string): boolean {
  const normalise = (p: string) => (p.length > 1 ? p.replace(/\/+$/, "") : p);
  const current = normalise(currentPath);
  const target = normalise(path);
  if (target === "/") return current === "/";
  return current === target || current.startsWith(`${target}/`);
}

/** Every distinct destination the global navigation links to. */
export function allNavDestinations(): string[] {
  const paths = [
    ...PRIMARY_NAV.map((i) => i.to),
    ...EXPLORE_GROUPS.flatMap((g) => g.items.map((i) => i.to)),
    ...MOBILE_TABS.map((i) => i.to),
  ];
  return [...new Set(paths)];
}
