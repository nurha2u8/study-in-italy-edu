export interface PageHeroDefault {
  routePath: string;
  label: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  videoUrl: string;
  posterUrl: string;
  ctaLabel?: string;
  ctaHref?: string;
  compact?: boolean;
}

export const PAGE_HERO_DEFAULTS: Record<string, PageHeroDefault> = {
  "/": {
    routePath: "/",
    label: "Homepage",
    eyebrow: "Official Admissions Portal · A.Y. 2026/27 – 2027/28",
    title: "Your Trusted Pathway to Study in Italy, Step by Step.",
    subtitle:
      "Explore 47 public universities, verified English-taught programmes, live admission deadlines, up to 100% DSU tuition waiver & annual stipend (based on regional ISEE eligibility), CIMEA and DOV equivalence, and mandatory consular visa guidance — all in one unified portal.",
    videoUrl: "/media/editorial/eurobangla-italy-hero.mp4",
    posterUrl: "/media/editorial/eurobangla-italy-hero.webp",
    ctaLabel: "Book Free Consultation",
    ctaHref: "/consultation",
    compact: false,
  },
  "/deadlines": {
    routePath: "/deadlines",
    label: "Deadlines & Calls",
    eyebrow: "University Application Rounds",
    title: "Italian University Admission Deadlines & Calls",
    subtitle:
      "Compare published application rounds, source labels, available fees and official portals. Confirm requirements with the university.",
    videoUrl: "/media/deadlines-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-application-deadlines.webp",
    ctaLabel: "Check Eligibility",
    ctaHref: "/eligibility",
    compact: false,
  },
  "/cents-seat-tracker": {
    routePath: "/cents-seat-tracker",
    label: "CEnT-S Seat Tracker",
    eyebrow: "CISIA @CASA At-Home Exam Monitor",
    title: "CEnT-S Seat Tracker & WhatsApp Alerts",
    subtitle:
      "Check published CISIA @CASA sessions and the latest source status. Opt in to WhatsApp alerts when the delivery service is configured.",
    videoUrl: "/media/cents-exam-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-cents-exam.webp",
    ctaLabel: "Explore Universities",
    ctaHref: "/universities",
    compact: false,
  },
  "/universities": {
    routePath: "/universities",
    label: "Public Universities Directory",
    eyebrow: "47 Italian State Campuses",
    title: "Explore Italian Public Universities",
    subtitle:
      "Compare live application fees, Master's CGPA cutoffs, IELTS/MOI rules, regional DSU grants, and English-taught degrees.",
    videoUrl: "/media/universities-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-university-campus.webp",
    ctaLabel: "Open Campus Map",
    ctaHref: "/map",
    compact: false,
  },
  "/blog": {
    routePath: "/blog",
    label: "Academic Magazine & Dossiers",
    eyebrow: "Academic Magazine & University Dossiers · 2026/27",
    title: "Study in Italy Dossiers, DSU Playbooks & Admissions Guides",
    subtitle:
      "Complete university-by-university admission dossiers across 47 Italian public universities paired with visa rules and city living budgets.",
    videoUrl: "/media/blog-dossier-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-university-library.webp",
    ctaLabel: "Check Eligibility",
    ctaHref: "/eligibility",
    compact: false,
  },
  "/blog/$slug": {
    routePath: "/blog/$slug",
    label: "University Dossier Detail",
    eyebrow: "University Dossier · Italy 2026/27",
    title: "University Admissions, DSU & Student Living Dossier",
    subtitle:
      "Verified entry requirements, English-taught courses, live call fees, regional DSU agency grants, and arrival essentials.",
    videoUrl: "/media/blog-dossier-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-university-library.webp",
    compact: false,
  },
  "/finder": {
    routePath: "/finder",
    label: "AI Course Finder",
    eyebrow: "720+ English-Taught Degrees",
    title: "Find Your Ideal English-Taught Degree in Italy",
    subtitle:
      "Filter Bachelor's, Master's, and PhD programmes across all 47 Italian public universities by subject, city, and English proof.",
    videoUrl: "/media/universities-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-computer-science-lab.webp",
    ctaLabel: "Check Eligibility",
    ctaHref: "/eligibility",
    compact: true,
  },
  "/eligibility": {
    routePath: "/eligibility",
    label: "Eligibility & Readiness Checker",
    eyebrow: "Profile Evaluation · 2026/27 Rules",
    title: "Check Your Italy Admission & Visa Readiness",
    subtitle:
      "Verify 12-year schooling, CGPA cutoffs, MOI vs mandatory IELTS 6.0 Embassy rules, and DSU eligibility in 60 seconds.",
    videoUrl: "/media/universities-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-application-workspace.webp",
    ctaLabel: "Book Free Consultation",
    ctaHref: "/consultation",
    compact: true,
  },
  "/scholarships": {
    routePath: "/scholarships",
    label: "DSU Regional Scholarships",
    eyebrow: "Regional Welfare Grants · ISEE Parificato",
    title: "Italian Regional DSU Scholarships & Official Portals",
    subtitle:
      "How regional right-to-study scholarships work, what they can cover, the ISEE Parificato documents to prepare, and the agency that covers your university.",
    videoUrl: "/media/library-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-scholarship-library.webp",
    ctaLabel: "Calculate Your Budget",
    ctaHref: "/cost-calculator",
    compact: false,
  },
  "/erasmus": {
    routePath: "/erasmus",
    label: "Erasmus Mundus & Exchange",
    eyebrow: "European Mobility & Joint Degrees",
    title: "Erasmus+ & Erasmus Mundus Opportunities in Italy",
    subtitle:
      "Discover fully funded EU exchange semesters and joint Master's degrees hosted by Italian public universities.",
    videoUrl: "/media/library-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-student-arrival-italy.webp",
    ctaLabel: "Explore Scholarships",
    ctaHref: "/scholarships",
    compact: true,
  },
  "/cost-calculator": {
    routePath: "/cost-calculator",
    label: "Cost Calculator",
    eyebrow: "Budget planner · EUR",
    title: "Study in Italy Budget & Cost Calculator",
    subtitle:
      "Estimate your yearly costs, the cash you need before you arrive, and a total for your whole programme. It runs in your browser and saves nothing.",
    videoUrl: "/media/library-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-scholarship-financial-planning.webp",
    ctaLabel: "Explore Italian cities",
    ctaHref: "/cities",
    compact: true,
  },
  "/checklist": {
    routePath: "/checklist",
    label: "Document & Visa Checklist",
    eyebrow: "Step-by-Step Compliance",
    title: "Mandatory Admissions, CIMEA & Visa Document Checklist",
    subtitle:
      "Interactive checklist covering Education Board attestation, MoFA apostille, CIMEA, Universitaly, and VFS visa submission.",
    videoUrl: "/media/library-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-student-visa-documents.webp",
    ctaLabel: "Book Document Review",
    ctaHref: "/consultation",
    compact: true,
  },
  "/cities": {
    routePath: "/cities",
    label: "Italian Student Cities",
    eyebrow: "Student Life & Monthly Budgets",
    title: "Compare Living Costs Across Italian Student Cities",
    subtitle:
      "Room rents, part-time job rates, student transit passes, and Questura / Agenzia delle Entrate offices city by city.",
    videoUrl: "/media/universities-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-student-city-exploration.webp",
    ctaLabel: "Open Cost Calculator",
    ctaHref: "/cost-calculator",
    compact: true,
  },
  "/regions": {
    routePath: "/regions",
    label: "Italian Regions",
    eyebrow: "North, Central & South Italy",
    title: "Italian Regions & Regional DSU Agencies",
    subtitle:
      "Browse all 20 Italian regions, compare regional DSU scholarship offices, and explore public campuses in each region.",
    videoUrl: "/media/universities-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-italian-train-journey.webp",
    ctaLabel: "View Campus Map",
    ctaHref: "/map",
    compact: true,
  },
  "/subjects": {
    routePath: "/subjects",
    label: "Subjects Directory",
    eyebrow: "Academic Disciplines in English",
    title: "Browse 720+ English-Taught Programmes by Subject",
    subtitle:
      "Compare Engineering, Computer Science, Economics, Medicine, Pharmacy, and Humanities degrees across Italian public universities.",
    videoUrl: "/media/universities-loop.mp4",
    posterUrl: "/media/universities-poster.jpg",
    ctaLabel: "Open Course Finder",
    ctaHref: "/finder",
    compact: true,
  },
  "/map": {
    routePath: "/map",
    label: "Interactive Campus Map",
    eyebrow: "Geolocated Italian Public Campuses",
    title: "Interactive Map of 47 Italian Public Universities",
    subtitle:
      "Explore campuses across Northern, Central, and Southern Italy with instant links to fees, courses, and DSU regions.",
    videoUrl: "/media/universities-loop.mp4",
    posterUrl: "/media/universities-poster.jpg",
    ctaLabel: "Browse Full Directory",
    ctaHref: "/universities",
    compact: true,
  },
  "/guides": {
    routePath: "/guides",
    label: "Admissions & Visa Guides",
    eyebrow: "Student Guides · 2026/27",
    title: "Step-by-Step Study in Italy Guides",
    subtitle:
      "Detailed walkthroughs for university portals, CIMEA verification, Universitaly pre-enrolment, DSU ISEE, and Permesso di Soggiorno.",
    videoUrl: "/media/blog-dossier-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-university-library.webp",
    ctaLabel: "Open Dossiers Hub",
    ctaHref: "/blog",
    compact: true,
  },
  "/guides/$slug": {
    routePath: "/guides/$slug",
    label: "Guide Article Detail",
    eyebrow: "Step-by-Step Playbook",
    title: "Admissions, Visa & Living in Italy Guide",
    subtitle:
      "Actionable templates, official links, and verified rules for Bangladeshi and international applicants.",
    videoUrl: "/media/blog-dossier-loop.mp4",
    posterUrl: "/media/editorial/eurobangla-university-library.webp",
    compact: true,
  },
  "/reviews": {
    routePath: "/reviews",
    label: "Student Reviews",
    eyebrow: "Verified Student Community",
    title: "Student Experiences & Community Reviews",
    subtitle:
      "Read feedback from students navigating Italian public university admissions, DSU scholarships, and visa approvals.",
    videoUrl: "/media/reviews-loop.mp4",
    posterUrl: "/media/reviews-poster.jpg",
    ctaLabel: "Book Free Consultation",
    ctaHref: "/consultation",
    compact: true,
  },
  "/consultation": {
    routePath: "/consultation",
    label: "Free Consultation",
    eyebrow: "1-on-1 Admissions & Visa Counselling",
    title: "Book a Free Italy Admissions Consultation",
    subtitle:
      "Get a personalized shortlist of Italian public universities, DSU eligibility check, and CIMEA/visa roadmap.",
    videoUrl: "/media/library-loop.mp4",
    posterUrl: "/media/library-poster.jpg",
    compact: true,
  },
  "/visitors": {
    routePath: "/visitors",
    label: "Live Visitor Report",
    eyebrow: "Platform Transparency & Traffic",
    title: "Live Portal Statistics & Visitor Report",
    subtitle:
      "Privacy-friendly aggregate portal traffic and student engagement metrics across Study in Italy tools.",
    videoUrl: "/media/library-loop.mp4",
    posterUrl: "/media/library-poster.jpg",
    compact: true,
  },
  "/login": {
    routePath: "/login",
    label: "Portal Login Gateway",
    eyebrow: "Student & Staff Access",
    title: "Sign In to Euro-Bangla Admissions Portal",
    subtitle:
      "Access your personalized university application tracker, document checklist, CIMEA status, or staff command center.",
    videoUrl: "/media/editorial/eurobangla-italy-hero.mp4",
    posterUrl: "/media/editorial/eurobangla-italy-hero.webp",
    compact: true,
  },
  "/student": {
    routePath: "/student",
    label: "Student Portal",
    eyebrow: "Applicant Workspace",
    title: "Your Italy Admissions & Visa Dashboard",
    subtitle:
      "Track your university portal credentials, CIMEA verification, document milestones, and counsellor updates.",
    videoUrl: "/media/editorial/eurobangla-italy-hero.mp4",
    posterUrl: "/media/editorial/eurobangla-italy-hero.webp",
    compact: true,
  },
  "/admin": {
    routePath: "/admin",
    label: "Admin Command Center",
    eyebrow: "Full-Site CMS & Operations",
    title: "Euro-Bangla Full-Site Command Center",
    subtitle:
      "Manage live page videos, university fees, admission calls, blog dossiers, CEnT-S WhatsApp alerts, and student records.",
    videoUrl: "/media/library-loop.mp4",
    posterUrl: "/media/library-poster.jpg",
    compact: true,
  },
  "/privacy-policy": {
    routePath: "/privacy-policy",
    label: "Privacy Policy",
    eyebrow: "Legal & Data Protection",
    title: "Privacy Policy",
    subtitle:
      "How Euro-Bangla Student Helpline handles inquiry data, WhatsApp seat alerts, and privacy-friendly analytics.",
    videoUrl: "/media/editorial/eurobangla-italy-hero.mp4",
    posterUrl: "/media/editorial/eurobangla-italy-hero.webp",
    compact: true,
  },
  "/terms": {
    routePath: "/terms",
    label: "Terms & Conditions",
    eyebrow: "Platform Terms",
    title: "Terms & Conditions",
    subtitle:
      "Informational scope, official university/embassy authority, and acceptable use terms for it.alii.uk.",
    videoUrl: "/media/editorial/eurobangla-italy-hero.mp4",
    posterUrl: "/media/editorial/eurobangla-italy-hero.webp",
    compact: true,
  },
};

export const ALL_MANAGED_ROUTES = Object.values(PAGE_HERO_DEFAULTS);

export function resolveMatchedRoutePath(pathname: string): string {
  const clean = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
  if (PAGE_HERO_DEFAULTS[clean]) return clean;
  if (clean.startsWith("/blog/")) return "/blog/$slug";
  if (clean.startsWith("/guides/")) return "/guides/$slug";
  if (clean.startsWith("/universities/")) return "/blog/$slug";
  return "/";
}
