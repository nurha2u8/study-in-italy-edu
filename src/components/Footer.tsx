"use client";

import { Link } from "@tanstack/react-router";
import { cmsConfigQuery } from "@/lib/cms-store";
import { useQuery } from "@tanstack/react-query";
import { BRAND } from "@/data/brand";
import {
  Building2,
  Calendar,
  Coins,
  Zap,
  Search,
  MapPin,
  BookOpen,
  Globe2,
  GraduationCap,
  Star,
  ShieldCheck,
  CheckCircle2,
  Compass,
  Grid,
  ArrowRight,
  WhatsAppIcon,
  FacebookIcon,
  ExternalLink,
  Lock,
  User,
  FileText,
} from "@/components/Icons";
import logo from "@/assets/euro-bangla-logo.png";

export function Footer() {
  const { data: cmsData } = useQuery(cmsConfigQuery);
  const cms = cmsData ?? {
    branding: {
      agencyName: BRAND.name,
      tagline: BRAND.tagline,
      officeAddress: BRAND.offices,
      whatsappNumber: BRAND.whatsapp,
      supportEmail: "info@eurobangla.com",
    },
    showPublicVisitorCounter: true,
  };
  const liveWhatsappUrl = `https://wa.me/8801410005623`;

  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--foreground)]" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">Site Footer</h2>

      <div className="mx-auto max-w-7xl px-4 pt-14 pb-32 sm:px-6 sm:pt-16 lg:px-8 lg:py-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center gap-2">
              <img src={logo} alt="" className="h-9 w-9 rounded-xl bg-white object-contain p-0.5" />
              <span className="font-display text-xl font-extrabold text-[var(--foreground)]">
                Euro-<span className="text-emerald-800">Bangla</span>
              </span>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-[var(--muted-foreground)]">
              {cms.branding.tagline}. Dedicated guidance for students planning higher education at public universities in Italy.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={liveWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-900"
              >
                <WhatsAppIcon className="h-4 w-4 fill-current shrink-0" />
                <span>WhatsApp</span>
              </a>
              <a
                href={BRAND.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700 shadow-sm"
              >
                <FacebookIcon className="h-4 w-4 fill-current shrink-0" />
                <span>Facebook</span>
              </a>
            </div>
            <address className="space-y-1.5 text-sm not-italic text-[var(--muted-foreground)]">
              <p>{cms.branding.officeAddress || BRAND.offices}</p>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <a href={`tel:${BRAND.phoneIt.replace(/\s/g, "")}`} className="whitespace-nowrap underline transition hover:text-[var(--primary-hover)]">
                  {BRAND.phoneIt}
                </a>
                <span aria-hidden="true">·</span>
                <a href={`mailto:${cms.branding.supportEmail}`} className="break-all underline transition hover:text-[var(--primary-hover)]">
                  {cms.branding.supportEmail}
                </a>
              </p>
            </address>
          </div>

          {/* Universities & Admissions */}
          <nav aria-label="Universities & Admissions">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--foreground)]">Universities & Admissions</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li><Link to="/universities" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><Building2 className="h-3.5 w-3.5 text-primary" /><span>47 Public Universities</span></Link></li>
              <li><Link to="/deadlines" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><Calendar className="h-3.5 w-3.5 text-emerald-700" /><span>Live Deadlines &amp; Fees</span></Link></li>
              <li><Link to="/cost-calculator" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><Coins className="h-3.5 w-3.5 text-amber-700" /><span>Cost Calculator</span></Link></li>
              <li><Link to="/cents-seat-tracker" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><Zap className="h-3.5 w-3.5 text-rose-700" /><span>CEnT-S Seat Tracker</span></Link></li>
              <li><Link to="/finder" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><Search className="h-3.5 w-3.5 text-blue-700" /><span>AI Course Finder</span></Link></li>
              <li><Link to="/checklist" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><CheckCircle2 className="h-3.5 w-3.5 text-purple-700" /><span>Application Checklist</span></Link></li>
              <li><Link to="/login" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><Lock className="h-3.5 w-3.5 text-primary" /><span>Portal Login Gateway</span></Link></li>
            </ul>
          </nav>

          {/* Scholarships & Student Life */}
          <nav aria-label="Scholarships & Student Life">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--foreground)]">Scholarships &amp; Student Life</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li><Link to="/scholarships" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><Coins className="h-3.5 w-3.5 text-emerald-700" /><span>DSU Regional Scholarships</span></Link></li>
              <li><Link to="/erasmus" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><Globe2 className="h-3.5 w-3.5 text-indigo-700" /><span>Erasmus+ &amp; EU Exchange</span></Link></li>
              <li><Link to="/cities" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><Building2 className="h-3.5 w-3.5 text-teal-700" /><span>City Living Costs</span></Link></li>
              <li><Link to="/regions" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><Compass className="h-3.5 w-3.5 text-sky-700" /><span>Italian Regions &amp; DSU</span></Link></li>
              <li><Link to="/map" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><MapPin className="h-3.5 w-3.5 text-red-700" /><span>Interactive Campus Map</span></Link></li>
              <li><Link to="/reviews" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><Star className="h-3.5 w-3.5 text-yellow-700" /><span>Student Reviews</span></Link></li>
            </ul>
          </nav>

          {/* Resources & Legal */}
          <nav aria-label="Resources & Legal">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--foreground)]">Resources &amp; Legal</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li><Link to="/guides" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><BookOpen className="h-3.5 w-3.5 text-amber-700" /><span>Admissions &amp; Visa Guides</span></Link></li>
              <li><Link to="/subjects" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><Grid className="h-3.5 w-3.5 text-primary" /><span>Subjects &amp; Courses</span></Link></li>
              <li><Link to="/blog" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><FileText className="h-3.5 w-3.5 text-emerald-700" /><span>Blog &amp; Dossiers</span></Link></li>
              <li><Link to="/privacy-policy" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><ShieldCheck className="h-3.5 w-3.5 text-slate-500" /><span>Privacy Policy</span></Link></li>
              <li><Link to="/terms" className="flex items-center gap-2 text-[var(--muted-foreground)] transition hover:text-[var(--primary-hover)]"><FileText className="h-3.5 w-3.5 text-slate-500" /><span>Terms &amp; Conditions</span></Link></li>
            </ul>
          </nav>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row">
          <p className="text-center text-xs text-[var(--muted-foreground)] sm:text-left">
            © {new Date().getFullYear()} Euro-Bangla Student Helpline. Independent informational resource.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-[var(--muted-foreground)] sm:justify-end sm:pr-14 lg:pr-0">
            <Link to="/privacy-policy" className="underline underline-offset-2 transition hover:text-[var(--primary-hover)]">Privacy</Link>
            <Link to="/terms" className="underline underline-offset-2 transition hover:text-[var(--primary-hover)]">Terms</Link>
            <Link to="/blog" className="underline underline-offset-2 transition hover:text-[var(--primary-hover)]">Blog</Link>
            <span aria-hidden="true">·</span>
            <a href="https://www.universitaly.it/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 transition hover:text-[var(--primary-hover)]">Universitaly <ExternalLink className="h-3 w-3" /></a>
            <a href="https://cimea-diplome.it/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 transition hover:text-[var(--primary-hover)]">CIMEA Diplome <ExternalLink className="h-3 w-3" /><span className="sr-only"> (opens in a new tab)</span></a>
          </div>
        </div>
      </div>
    </footer>
  );
}
