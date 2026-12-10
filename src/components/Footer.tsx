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
    <footer className="bg-slate-900 text-slate-300" aria-labelledby="footer-heading">
      <h2 id="footer-heading" className="sr-only">Site Footer</h2>

      <div className="mx-auto max-w-7xl px-4 py-14 sm:py-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-5">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex items-center gap-2">
              <img src={logo} alt="" className="h-9 w-9 rounded-xl bg-white object-contain p-0.5" />
              <span className="font-display text-xl font-extrabold text-white">
                Euro-<span className="text-emerald-400">Bangla</span>
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
              {cms.branding.tagline}. Dedicated guidance for students planning higher education at public universities in Italy.
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={liveWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-600 shadow-sm"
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
            <address className="not-italic text-sm text-slate-400 space-y-1.5">
              <p>{cms.branding.officeAddress || BRAND.offices}</p>
              <p>
                <a href={`tel:${BRAND.phoneIt.replace(/\s/g, "")}`} className="hover:text-white transition underline">
                  {BRAND.phoneIt}
                </a>
                <span className="mx-2">·</span>
                <a href={`mailto:${cms.branding.supportEmail}`} className="hover:text-white transition underline">
                  {cms.branding.supportEmail}
                </a>
              </p>
            </address>
          </div>

          {/* Universities & Admissions */}
          <nav aria-label="Universities & Admissions">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Universities & Admissions</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li><Link to="/universities" className="text-slate-300 hover:text-white transition flex items-center gap-2"><Building2 className="h-3.5 w-3.5 text-primary" /><span>47 Public Universities</span></Link></li>
              <li><Link to="/deadlines" className="text-slate-300 hover:text-white transition flex items-center gap-2"><Calendar className="h-3.5 w-3.5 text-emerald-500" /><span>Live Deadlines &amp; Fees</span></Link></li>
              <li><Link to="/cost-calculator" className="text-slate-300 hover:text-white transition flex items-center gap-2"><Coins className="h-3.5 w-3.5 text-amber-500" /><span>Cost Calculator</span></Link></li>
              <li><Link to="/cents-seat-tracker" className="text-slate-300 hover:text-white transition flex items-center gap-2"><Zap className="h-3.5 w-3.5 text-rose-500" /><span>CEnT-S Seat Tracker</span></Link></li>
              <li><Link to="/finder" className="text-slate-300 hover:text-white transition flex items-center gap-2"><Search className="h-3.5 w-3.5 text-blue-500" /><span>AI Course Finder</span></Link></li>
              <li><Link to="/checklist" className="text-slate-300 hover:text-white transition flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-purple-500" /><span>Application Checklist</span></Link></li>
              <li><Link to="/login" className="text-slate-400 hover:text-white transition flex items-center gap-2"><Lock className="h-3.5 w-3.5 text-primary" /><span>Portal Login Gateway</span></Link></li>
            </ul>
          </nav>

          {/* Scholarships & Student Life */}
          <nav aria-label="Scholarships & Student Life">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Scholarships &amp; Student Life</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li><Link to="/scholarships" className="text-slate-300 hover:text-white transition flex items-center gap-2"><Coins className="h-3.5 w-3.5 text-emerald-500" /><span>DSU Regional Scholarships</span></Link></li>
              <li><Link to="/erasmus" className="text-slate-300 hover:text-white transition flex items-center gap-2"><Globe2 className="h-3.5 w-3.5 text-indigo-500" /><span>Erasmus+ &amp; EU Exchange</span></Link></li>
              <li><Link to="/cities" className="text-slate-300 hover:text-white transition flex items-center gap-2"><Building2 className="h-3.5 w-3.5 text-teal-500" /><span>City Living Costs</span></Link></li>
              <li><Link to="/regions" className="text-slate-300 hover:text-white transition flex items-center gap-2"><Compass className="h-3.5 w-3.5 text-sky-500" /><span>Italian Regions &amp; DSU</span></Link></li>
              <li><Link to="/map" className="text-slate-300 hover:text-white transition flex items-center gap-2"><MapPin className="h-3.5 w-3.5 text-red-500" /><span>Interactive Campus Map</span></Link></li>
              <li><Link to="/reviews" className="text-slate-300 hover:text-white transition flex items-center gap-2"><Star className="h-3.5 w-3.5 text-yellow-500" /><span>Student Reviews</span></Link></li>
            </ul>
          </nav>

          {/* Resources & Legal */}
          <nav aria-label="Resources & Legal">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Resources &amp; Legal</h3>
            <ul className="mt-3 space-y-2.5 text-sm">
              <li><Link to="/guides" className="text-slate-300 hover:text-white transition flex items-center gap-2"><BookOpen className="h-3.5 w-3.5 text-amber-500" /><span>Admissions &amp; Visa Guides</span></Link></li>
              <li><Link to="/subjects" className="text-slate-300 hover:text-white transition flex items-center gap-2"><Grid className="h-3.5 w-3.5 text-primary" /><span>Subjects &amp; Courses</span></Link></li>
              <li><Link to="/blog" className="text-slate-300 hover:text-white transition flex items-center gap-2"><FileText className="h-3.5 w-3.5 text-emerald-500" /><span>Blog &amp; Dossiers</span></Link></li>
              <li><Link to="/privacy-policy" className="text-slate-300 hover:text-white transition flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-slate-400" /><span>Privacy Policy</span></Link></li>
              <li><Link to="/terms" className="text-slate-300 hover:text-white transition flex items-center gap-2"><FileText className="h-3.5 w-3.5 text-slate-400" /><span>Terms &amp; Conditions</span></Link></li>
            </ul>
          </nav>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 border-t border-slate-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-400 text-center sm:text-left">
            © {new Date().getFullYear()} Euro-Bangla Student Helpline. Independent informational resource.
          </p>
          <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 text-xs text-slate-400">
            <Link to="/privacy-policy" className="hover:text-white transition underline underline-offset-2">Privacy</Link>
            <Link to="/terms" className="hover:text-white transition underline underline-offset-2">Terms</Link>
            <Link to="/blog" className="hover:text-white transition underline underline-offset-2">Blog</Link>
            <span aria-hidden="true">·</span>
            <a href="https://www.universitaly.it/" target="_blank" rel="noopener noreferrer" className="hover:text-white transition flex items-center gap-1">Universitaly <ExternalLink className="h-3 w-3" /></a>
            <a href="https://www.cimea.it/" target="_blank" rel="noopener noreferrer" className="hover:text-white transition flex items-center gap-1">CIMEA <ExternalLink className="h-3 w-3" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
}