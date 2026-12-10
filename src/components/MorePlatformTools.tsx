import React from "react";
import { Link } from "@tanstack/react-router";
import { BRAND } from "@/data/brand";
import {
  Building2,
  Calendar,
  Zap,
  BookOpen,
  Bot,
  Coins,
  Wallet,
  CheckSquare,
  MapPin,
  ShieldCheck,
  GraduationCap,
  WhatsAppIcon,
  ArrowRight,
  ExternalLink,
  Sparkles,
} from "@/components/Icons";

export interface PlatformToolItem {
  id: string;
  title: string;
  titleBn?: string;
  description: string;
  href: string;
  isExternal?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  badge: string;
  badgeColor: string;
  iconBg: string;
}

export const PLATFORM_TOOLS: PlatformToolItem[] = [
  {
    id: "tool-universities",
    title: "Italian Universities Directory",
    titleBn: "৫৭+ ইতালিয়ান স্টেট বিশ্ববিদ্যালয়",
    description: "Explore 57+ public Italian universities, QS world rankings, English degrees, and minimum GPA/IELTS criteria.",
    href: "/universities",
    icon: Building2,
    badge: "57+ Universities",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
    iconBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  },
  {
    id: "tool-deadlines",
    title: "Deadlines & Live Calls Tracker",
    titleBn: "লাইভ ইনটেক ডেডলাইন ও কল ট্র্যাকার",
    description: "Real-time tracking of 1st, 2nd, and 3rd admission intake deadlines with closing-soon countdown timers.",
    href: "/deadlines",
    icon: Calendar,
    badge: "Live Calls",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    iconBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "tool-cents",
    title: "CEnT-S & TOLC Seat Tracker",
    titleBn: "লাইভ সিট ট্র্যাকার ও হোয়াটসঅ্যাপ অ্যালার্ট",
    description: "Monitor real-time at-home exam availability with automated instant WhatsApp seat opening notifications.",
    href: "/cents-seat-tracker",
    icon: Zap,
    badge: "Instant Alerts",
    badgeColor: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    iconBg: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    id: "tool-subjects",
    title: "Subjects Scope & Curriculum",
    titleBn: "৭২০+ ইংলিশ কোর্স সিলেবাস ও স্কোপ",
    description: "Browse 720+ English-taught programmes with complete course syllabi, admission requirements, and career scope.",
    href: "/subjects",
    icon: BookOpen,
    badge: "720+ Degrees",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
    iconBg: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  },
  {
    id: "tool-finder",
    title: "AI Course & University Finder",
    titleBn: "এআই প্রোগ্রাম ও ইউনিভার্সিটি ফাইন্ডার",
    description: "Instant personalized programme matching based on your previous GPA, IELTS score, and budget profile.",
    href: "/finder",
    icon: Bot,
    badge: "AI Powered",
    badgeColor: "bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
    iconBg: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  },
  {
    id: "tool-scholarships",
    title: "Regional DSU Scholarships",
    titleBn: "ইতালির আঞ্চলিক ডিএসইউ স্কলারশিপ",
    description: "Directory of 21 regional Italian DSU scholarship agencies, ISEE Parificato document guidance, and official portals.",
    href: "/scholarships",
    icon: Coins,
    badge: "Regional DSU",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    iconBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
  {
    id: "tool-cost-calc",
    title: "Living Cost & Budget Calculator",
    titleBn: "ইতালি লিভিং কস্ট ও বাজেট ক্যালকুলেটর",
    description: "Detailed city-by-city breakdown of rent, food, travel, and one-time arrival expenses across Italian regions.",
    href: "/cost-calculator",
    icon: Wallet,
    badge: "City-by-City",
    badgeColor: "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-950/60 dark:text-teal-300 dark:border-teal-800",
    iconBg: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
  },
  {
    id: "tool-checklist",
    title: "Document Checklist & Roadmap",
    titleBn: "১৪টি প্রয়োজনীয় ডকুমেন্টস চেকলিস্ট",
    description: "14-step preparation guide: Education Board & MOFA attestation, CIMEA, Universitaly, and Dhaka Embassy visa.",
    href: "/checklist",
    icon: CheckSquare,
    badge: "14 Steps",
    badgeColor: "bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800",
    iconBg: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  },
  {
    id: "tool-map",
    title: "Interactive Italian Campus Map",
    titleBn: "ইন্টারেক্টিভ ক্যাম্পাস ম্যাপ ও লোকেশন",
    description: "Geographic map of state universities across Northern (Lombardy, Veneto), Central, and Southern Italy.",
    href: "/map",
    icon: MapPin,
    badge: "Interactive Map",
    badgeColor: "bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
    iconBg: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  },
  {
    id: "tool-dov",
    title: "DOV vs CIMEA Equivalence Guide",
    titleBn: "ডিওভি বনাম চিমিয়া সমতা নির্দেশিকা",
    description: "In-depth guide on Declaration of Value (DOV) vs CIMEA Statement of Comparability for Bangladeshi students.",
    href: "/guides/declaration-of-value-dov",
    icon: ShieldCheck,
    badge: "Official Guide",
    badgeColor: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    iconBg: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  },
  {
    id: "tool-phd",
    title: "100% Funded PhD in Italy",
    titleBn: "১০০% ফান্ডেড পিএইচডি গাইড",
    description: "Complete roadmap to tax-free research fellowships (€1,200–€1,600/month) with zero tuition fees across Italy.",
    href: "/guides/phd-in-italy",
    icon: GraduationCap,
    badge: "Monthly Salary",
    badgeColor: "bg-violet-100 text-violet-800 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800",
    iconBg: "bg-violet-500/10 text-violet-600 dark:text-violet-400",
  },
  {
    id: "tool-helpline",
    title: "Admissions Desk WhatsApp",
    titleBn: "অ্যাডমিশন ডেস্ক সরাসরি হোয়াটসঅ্যাপ",
    description: "Dedicated 1-on-1 counselor assistance for enrolled students. Daily 10:00 AM – 10:00 PM (BST).",
    href: "https://wa.me/8801410005623?text=Hi%20Euro-Bangla%20Admissions%20Desk,%20I%20need%20guidance%20for%20my%20applications.",
    isExternal: true,
    icon: WhatsAppIcon,
    badge: "01410005623",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    iconBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  },
];

interface MorePlatformToolsProps {
  className?: string;
  title?: string;
  subtitle?: string;
  currentPath?: string;
}

export function MorePlatformTools({
  className = "",
  title = "More Admissions Tools & Platform Portals",
  subtitle = "Quick access to all essential Study in Italy admission tools, calculators, guides, and trackers.",
  currentPath,
}: MorePlatformToolsProps) {
  const visibleTools = currentPath
    ? PLATFORM_TOOLS.filter((t) => t.href !== currentPath)
    : PLATFORM_TOOLS;

  return (
    <section className={`luxury-glass-card mt-10 rounded-3xl p-6 sm:p-8 ${className}`}>
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border/60">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 text-primary border border-primary/20 px-3 py-1 text-[11px] font-black uppercase tracking-wider mb-2">
            <Sparkles className="h-3 w-3" />
            <span>Euro-Bangla Platform Directory</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-foreground tracking-tight">{title}</h2>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        </div>

        <a
          href="https://wa.me/8801410005623?text=Hi%20Euro-Bangla,%20I%20want%20to%20learn%20more%20about%20your%20services."
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full wa-brand-btn px-4 py-2.5 text-xs font-bold shadow-xs whitespace-nowrap self-start sm:self-auto btn-interactive"
        >
          <WhatsAppIcon className="h-4 w-4 fill-current" />
          <span>Hotline: 01410005623</span>
        </a>
      </div>

      {/* Tools Cards Grid */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {visibleTools.map((tool) => {
          const IconComponent = tool.icon;
          const isWhatsApp = tool.isExternal;

          const cardContent = (
            <div className="luxury-glass-card group relative flex flex-col justify-between h-full rounded-2xl p-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tool.iconBg} font-bold shadow-2xs`}>
                    <IconComponent className="h-5 w-5" />
                  </div>
                  <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${tool.badgeColor}`}>
                    {tool.badge}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
                  {tool.title}
                </h3>
                {tool.titleBn && (
                  <p className="text-[11px] text-muted-foreground/90 font-medium mt-0.5">
                    {tool.titleBn}
                  </p>
                )}
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed line-clamp-2">
                  {tool.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between text-xs font-bold text-primary group-hover:translate-x-0.5 transition-transform">
                <span>{isWhatsApp ? "Direct Chat" : "Open Portal"}</span>
                {isWhatsApp ? (
                  <ExternalLink className="h-3.5 w-3.5" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5" />
                )}
              </div>
            </div>
          );

          if (isWhatsApp) {
            return (
              <a
                key={tool.id}
                href={tool.href}
                target="_blank"
                rel="noopener noreferrer"
                className="block h-full"
              >
                {cardContent}
              </a>
            );
          }

          return (
            <Link key={tool.id} to={tool.href} className="block h-full">
              {cardContent}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
