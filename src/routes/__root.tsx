import { createRootRouteWithContext, Outlet, Link, HeadContent, Scripts, useRouterState } from "@tanstack/react-router";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { useState, useEffect, useRef, useMemo, type ReactNode } from "react";
import { MotionConfig, motion, useScroll, useSpring } from "motion/react";
import appCss from "../styles.css?url";
import { BRAND } from "@/data/brand";
import { cmsConfigQuery, DEFAULT_CMS_CONFIG, buildWhatsappUrl } from "@/lib/cms-store";
import { HelpMeBot } from "@/components/HelpMeBot";
import { FloatingWhatsApp } from "@/components/FloatingWhatsApp";
import { VisitorTracker } from "@/components/VisitorTracker";
import { VisitorCounterBadge } from "@/components/VisitorCounterBadge";
import { CookieConsent } from "@/components/CookieConsent";
import { PageVideoHero } from "@/components/PageVideoHero";
import { resolveMatchedRoutePath } from "@/lib/page-hero-defaults";
import { Navigation } from "@/components/Navigation";
import { Footer } from "@/components/Footer";
import {
  Building2,
  Calendar,
  Coins,
  Wallet,
  Zap,
  Search,
  CheckSquare,
  Globe2,
  MapPin,
  BookOpen,
  GraduationCap,
  Star,
  Menu as MenuIcon,
  X as CloseIcon,
  ChevronDown,
  ChevronRight,
  WhatsAppIcon,
  FacebookIcon,
  Phone,
  Mail,
  ExternalLink,
  FileText,
  Lock,
  ShieldCheck,
  CheckCircle2,
  Compass,
  Grid,
  User,
} from "@/components/Icons";

interface RouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { title: "Study in Italy – Admissions & Scholarships | Euro-Bangla" },
      { name: "description", content: "Comprehensive guide to 47+ Italian public universities, live admission deadlines, DSU scholarships, CEnT-S tracker, CIMEA and visa." },
      { name: "keywords", content: "study in italy, DSU scholarship, CIMEA, CEnT-S, TOLC exam, Italian public universities, study abroad bangladesh, DOV, universitaly" },
      { name: "author", content: "Euro-Bangla Student Helpline" },
      { name: "robots", content: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" },

      // Open Graph Tags for Social Sharing (WhatsApp, Facebook, LinkedIn)
      { property: "og:site_name", content: "Euro-Bangla Student Helpline" },
      { property: "og:title", content: "Study in Italy – Admissions & Scholarships | Euro-Bangla" },
      { property: "og:description", content: "Comprehensive guide to 47+ Italian public universities, live admission deadlines, DSU scholarships, CEnT-S tracker, CIMEA and visa." },
      { property: "og:url", content: "https://it.alii.uk/" },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "https://it.alii.uk/euro-bangla-logo.png" },
      { property: "og:image:secure_url", content: "https://it.alii.uk/euro-bangla-logo.png" },
      { property: "og:image:type", content: "image/png" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Euro-Bangla Study in Italy Admissions Portal" },
      { property: "og:locale", content: "en_US" },

      // Twitter Cards
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Study in Italy – Admissions & Scholarships" },
      { name: "twitter:description", content: "Comprehensive guide to 47+ Italian public universities, live admission deadlines, DSU scholarships, CEnT-S tracker & visa." },
      { name: "twitter:image", content: "https://it.alii.uk/euro-bangla-logo.png" },

      // Webmaster & Search Engine Verification
      { name: "google-site-verification", content: "47d144e14700aff9" },
      { name: "msvalidate.01", content: "4A0060D7969FDE541A8778566566F9D5" },
      { name: "theme-color", content: "#111827" },
    ],
    links: [
      { rel: "canonical", href: "https://it.alii.uk/" },
      { rel: "stylesheet", href: appCss },
      { rel: "preload", as: "image", href: "/media/home-hero-poster.jpg" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap" },
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "stylesheet", href: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": "https://it.alii.uk/#website",
        "url": "https://it.alii.uk/",
        "name": "Euro-Bangla Student Helpline",
        "description": "Comprehensive guide to 47+ Italian public universities, live admission deadlines, DSU scholarships, CEnT-S seat tracker, CIMEA, visa and student living.",
        "inLanguage": "en-US",
        "publisher": {
          "@id": "https://it.alii.uk/#organization",
        },
      },
      {
        "@type": "EducationalOrganization",
        "@id": "https://it.alii.uk/#organization",
        "name": "Euro-Bangla Student Helpline",
        "url": "https://it.alii.uk/",
        "logo": "https://it.alii.uk/euro-bangla-logo.png",
        "sameAs": [
          "https://wa.me/8801410005623",
        ],
        "contactPoint": {
          "@type": "ContactPoint",
          "telephone": "+8801410005623",
          "contactType": "student helpline",
          "availableLanguage": ["English", "Bengali"],
        },
        "address": {
          "@type": "PostalAddress",
          "addressLocality": "Dhaka",
          "addressCountry": "BD",
        },
      },
    ],
  };

  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>
        <MotionConfig reducedMotion="user">
          {children}
          <Scripts />
        </MotionConfig>
      </body>
    </html>
  );
}

// PC Desktop Navigation: compact single-row links
const PRIMARY_NAV = [
  { to: "/deadlines", label: "Deadlines", dot: true },
  { to: "/cents-seat-tracker", label: "CEnT-S", dot: true },
  { to: "/finder", label: "Course Finder" },
  { to: "/universities", label: "Universities" },
] as const;

// Mega Menu Columns
const MEGA_COL_UNIVERSITIES = [
  {
    to: "/universities",
    label: "47 Public Universities",
    desc: "Campuses, global rankings, course catalog & fees",
    icon: Building2,
    iconColor: "text-amber-500",
    badge: "47+ Unis",
    badgeColor: "bg-amber-50 text-amber-800 border border-amber-200",
  },
  {
    to: "/scholarships",
    label: "DSU Scholarships",
    desc: "100% tuition waiver + €7,500–€8,500/yr living grant",
    icon: Coins,
    iconColor: "text-emerald-500",
    badge: "Full Ride",
    badgeColor: "bg-emerald-50 text-emerald-800 border border-emerald-200",
  },
  {
    to: "/guides/phd-in-italy",
    label: "PhD in Italy (100% Funded)",
    desc: "Statutory €1,200–€1,650/mo salary & PNRR calls",
    icon: GraduationCap,
    iconColor: "text-primary",
    badge: "Funded",
    badgeColor: "bg-primary/10 text-primary border border-primary/20",
  },
  {
    to: "/cost-calculator",
    label: "Cost of Living Calculator",
    desc: "Simulate rent, grocery, transport & total budget",
    icon: Wallet,
    iconColor: "text-blue-500",
    badge: "Animated",
    badgeColor: "bg-blue-50 text-blue-800 border border-blue-200",
  },
];

const MEGA_COL_ADMISSIONS = [
  {
    to: "/guides/declaration-of-value-dov",
    label: "DOV vs CIMEA Legalisation",
    desc: "Consular DoV, attestation & CIMEA comparability",
    icon: FileText,
    iconColor: "text-amber-600",
    badge: "Essential",
    badgeColor: "bg-amber-50 text-amber-800 border border-amber-200",
  },
  {
    to: "/eligibility",
    label: "Academic Eligibility Checker",
    desc: "Check 12-yr schooling GPA & IELTS 6.0 criteria",
    icon: CheckCircle2,
    iconColor: "text-rose-500",
    badge: "Check",
    badgeColor: "bg-rose-50 text-rose-800 border border-rose-200",
  },
  {
    to: "/checklist",
    label: "Application Checklist",
    desc: "Document roadmap from registration to visa",
    icon: CheckSquare,
    iconColor: "text-purple-500",
  },
  {
    to: "/erasmus",
    label: "Erasmus+ & EU Exchange",
    desc: "EMJM full grants, dual degrees & mobility",
    icon: Globe2,
    iconColor: "text-indigo-500",
    badge: "EU",
    badgeColor: "bg-indigo-50 text-indigo-800 border border-indigo-200",
  },
];

const MEGA_COL_EXPLORE = [
  {
    to: "/map",
    label: "Interactive Campus Map",
    desc: "Geographic map of 47 universities across Italy",
    icon: MapPin,
    iconColor: "text-red-500",
  },
  {
    to: "/cities",
    label: "Browse by City",
    desc: "40+ university cities & student rental costs",
    icon: Building2,
    iconColor: "text-teal-600",
  },
  {
    to: "/regions",
    label: "Browse by Region",
    desc: "16 Italian regions & regional DSU agencies",
    icon: Compass,
    iconColor: "text-sky-600",
  },
  {
    to: "/subjects",
    label: "Subjects Scope & Overview",
    desc: "720+ English courses, curriculum, DSU & salaries",
    icon: BookOpen,
    iconColor: "text-primary",
    badge: "720+ Courses",
    badgeColor: "bg-primary/10 text-primary border border-primary/20",
  },
  {
    to: "/reviews",
    label: "Student Reviews",
    desc: "Real experiences & feedback from scholars",
    icon: Star,
    iconColor: "text-yellow-500",
  },
  {
    to: "/guides",
    label: "Admissions & Visa Guides",
    desc: "Universitaly, Codice Fiscale & Permesso guides",
    icon: BookOpen,
    iconColor: "text-amber-500",
  },
  {
    to: "/blog",
    label: "Blog & Admissions News",
    desc: "Latest intake updates, visa rules & tips",
    icon: FileText,
    iconColor: "text-emerald-600",
  },
];

// Bottom mobile app tabbar links: Strictly Deadlines, CEnT-S, Course Finder, and More
const MOBILE_BOTTOM_TABS = [
  {
    to: "/deadlines",
    label: "Deadlines",
    icon: Calendar,
    badgeText: "Live",
    badgeDotColor: "bg-emerald-500",
  },
  {
    to: "/cents-seat-tracker",
    label: "CEnT-S Tracker",
    icon: Zap,
    badgeText: "LIVE",
    badgeDotColor: "bg-rose-500",
  },
  {
    to: "/finder",
    label: "Course Finder",
    icon: Compass,
    badgeText: "AI",
    badgeDotColor: "bg-blue-500",
  },
] as const;

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { data: cmsData } = useQuery(cmsConfigQuery, queryClient);
  const cms = cmsData ?? DEFAULT_CMS_CONFIG;
  const routerState = useRouterState();
  const isPageLoading = routerState.status === "pending";
  const currentPath = routerState.location.pathname;
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 28, restDelta: 0.001 });

  const isPortalRoute = currentPath === "/login" || currentPath.startsWith("/admin") || currentPath.startsWith("/student");

  if (isPortalRoute) {
    return (
      <QueryClientProvider client={queryClient}>
        {/* Top Loading Progress Bar */}
        {isPageLoading && (
          <div className="fixed top-0 left-0 right-0 z-[100] h-1 bg-muted/40 overflow-hidden pointer-events-none">
            <div className="h-full w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-500 animate-loading-indeterminate" />
          </div>
        )}
        <div className="min-h-screen bg-[#FAF9F6] text-slate-900 antialiased">
          <Navigation config={{ showAnnouncementBar: false }} />
          <main>
            {currentPath !== "/student" &&
              !currentPath.startsWith("/student/") &&
              currentPath !== "/admin" &&
              !currentPath.startsWith("/admin/") && (
                <PageVideoHero
                  routePath={resolveMatchedRoutePath(currentPath)}
                  headingAs="h2"
                  compact
                />
              )}
            <Outlet />
          </main>
          <Footer />
        </div>
      </QueryClientProvider>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      {/* Top Global Loading Bar Animation */}
      {isPageLoading && (
        <div className="fixed top-0 left-0 right-0 z-[100] h-1 bg-muted/40 overflow-hidden pointer-events-none">
          <div className="h-full w-full bg-gradient-to-r from-primary via-amber-500 via-rose-500 to-emerald-500 animate-loading-indeterminate shadow-[0_0_14px_rgba(202,68,43,0.9)]" />
        </div>
      )}

      {/* Navigation with Announcement Bar */}
      <Navigation
        config={{
          showAnnouncementBar: Boolean(cms.announcementBar.enabled && (cms.announcementBar.message || cms.announcementBar.badge)),
          announcementMessage: cms.announcementBar.message,
          announcementLinkText: cms.announcementBar.linkText,
          announcementLinkUrl: cms.announcementBar.linkUrl,
        }}
      />

      {/* Main Content Area */}
      <main className="min-h-[calc(100vh-280px)] overflow-x-clip pb-36 sm:pb-32 lg:pb-0">
        {(() => {
          const matched = resolveMatchedRoutePath(currentPath);
          if (matched === "/" || matched === "/deadlines" || matched === "/cents-seat-tracker" || matched === "/blog" || matched === "/blog/$slug") {
            return null;
          }
          const headingAs = matched === "/consultation" || matched === "/visitors" ? "h1" : "h2";
          return <PageVideoHero routePath={matched} headingAs={headingAs} />;
        })()}
        <Outlet />
      </main>

      {/* Footer */}
      <Footer />

      <VisitorTracker />
      <CookieConsent />

      {/* Movable Floating Quick WhatsApp Counselor Button */}
      <FloatingWhatsApp />

      {/* Floating Messenger AI Assistant: Help Me Bot (Movable / Draggable) */}
      <HelpMeBot />
    </QueryClientProvider>
  );
}

function NotFoundComponent() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="font-display text-4xl font-bold text-primary">Page Not Found</h1>
      <p className="mt-3 text-muted-foreground text-sm">
        The page you are looking for does not exist or has been relocated.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <Link to="/" className="rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90 transition">
          Return to Home
        </Link>
        <Link to="/universities" className="rounded-full border bg-card px-5 py-2.5 text-xs font-bold text-foreground hover:bg-muted transition">
          Browse Universities
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error }: { error: unknown }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="font-display text-3xl font-bold text-destructive">Something went wrong</h1>
      <p className="mt-3 text-xs text-muted-foreground">
        {error instanceof Error ? error.message : "An unexpected error occurred while loading this page."}
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          onClick={() => window.location.reload()}
          className="rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground hover:opacity-90 transition"
        >
          Reload Page
        </button>
        <Link to="/" className="rounded-full border bg-card px-5 py-2.5 text-xs font-bold text-foreground hover:bg-muted transition">
          Back to Safety
        </Link>
      </div>
    </div>
  );
}
