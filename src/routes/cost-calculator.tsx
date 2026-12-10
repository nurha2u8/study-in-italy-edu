import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { BRAND } from "@/data/brand";
import universitiesData from "@/data/universities.json";
import callsData from "@/data/calls.json";
import { resolveCanonicalUniversitySlug } from "@/lib/deadlines";
import { getUniversityImage } from "@/data/university-images";
import {
  Building2,
  Coins,
  Wallet,
  Search,
  Check,
  ExternalLink,
  Sparkles,
  GraduationCap,
  ShieldCheck,
  ArrowRight,
  WhatsAppIcon,
  HelpCircle,
  RotateCcw,
} from "@/components/Icons";
import { Ambient3DBackdrop, DepthSection, ScrollReveal } from "@/components/motion";

export const Route = createFileRoute("/cost-calculator")({
  head: () => ({
    meta: [
      { title: "Study in Italy Cost Calculator (All 47 Universities) – Tuition, Living & DSU Savings" },
      {
        name: "description",
        content:
          "Calculate the exact financial budget for studying in Italy across all 47 Italian public universities: university tuition fees, DSU regional scholarship offsets, pre-departure visa costs in Bangladesh, initial landing expenses, and monthly living budgets.",
      },
      { property: "og:title", content: "Study in Italy Cost & Living Expense Calculator – All 47 Universities" },
      {
        property: "og:description",
        content:
          "Compare tuition fees, application fees, DSU stipends, and living costs for Milan, Rome, Turin, Bologna, Padua, and all 47 Italian public universities.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CostCalculator,
});

export interface UniversityCostItem {
  slug: string;
  name: string;
  city: string;
  region: string;
  tier: "High" | "Medium" | "Low";
  applicationFeeEur: number;
  annualTuitionStandardEur: number;
  annualTuitionWithDsuEur: number;
  dsuAgency: string;
  annualDsuStipendEur: number;
  baseRentSingle: number;
  baseRentShared: number;
  baseRentDorm: number;
  monthlyTransit: number;
  groceriesBase: number;
}

// City tier standards across Italy (Authoritative living cost benchmarks)
const CITY_PROFILES: Record<
  string,
  {
    tier: "High" | "Medium" | "Low";
    baseRentSingle: number;
    baseRentShared: number;
    baseRentDorm: number;
    monthlyTransit: number;
    groceriesBase: number;
  }
> = {
  // High Tier (Northern Metro & Historical Capitals)
  Milan: { tier: "High", baseRentSingle: 650, baseRentShared: 400, baseRentDorm: 250, monthlyTransit: 22, groceriesBase: 220 },
  Rome: { tier: "High", baseRentSingle: 550, baseRentShared: 350, baseRentDorm: 220, monthlyTransit: 35, groceriesBase: 210 },
  Florence: { tier: "High", baseRentSingle: 550, baseRentShared: 360, baseRentDorm: 220, monthlyTransit: 28, groceriesBase: 210 },
  Venice: { tier: "High", baseRentSingle: 540, baseRentShared: 350, baseRentDorm: 210, monthlyTransit: 25, groceriesBase: 210 },
  Bologna: { tier: "High", baseRentSingle: 520, baseRentShared: 340, baseRentDorm: 210, monthlyTransit: 27, groceriesBase: 210 },
  Bolzano: { tier: "High", baseRentSingle: 580, baseRentShared: 380, baseRentDorm: 230, monthlyTransit: 25, groceriesBase: 220 },

  // Medium Tier (Northern & Central Hubs)
  Turin: { tier: "Medium", baseRentSingle: 450, baseRentShared: 280, baseRentDorm: 190, monthlyTransit: 25, groceriesBase: 190 },
  Padua: { tier: "Medium", baseRentSingle: 440, baseRentShared: 270, baseRentDorm: 180, monthlyTransit: 24, groceriesBase: 190 },
  Genoa: { tier: "Medium", baseRentSingle: 400, baseRentShared: 250, baseRentDorm: 170, monthlyTransit: 25, groceriesBase: 180 },
  Pisa: { tier: "Medium", baseRentSingle: 390, baseRentShared: 250, baseRentDorm: 170, monthlyTransit: 22, groceriesBase: 180 },
  Pavia: { tier: "Medium", baseRentSingle: 420, baseRentShared: 260, baseRentDorm: 180, monthlyTransit: 20, groceriesBase: 190 },
  Bergamo: { tier: "Medium", baseRentSingle: 420, baseRentShared: 270, baseRentDorm: 180, monthlyTransit: 22, groceriesBase: 190 },
  Brescia: { tier: "Medium", baseRentSingle: 410, baseRentShared: 260, baseRentDorm: 180, monthlyTransit: 22, groceriesBase: 190 },
  Verona: { tier: "Medium", baseRentSingle: 430, baseRentShared: 270, baseRentDorm: 180, monthlyTransit: 24, groceriesBase: 190 },
  Trento: { tier: "Medium", baseRentSingle: 460, baseRentShared: 290, baseRentDorm: 190, monthlyTransit: 20, groceriesBase: 200 },
  Trieste: { tier: "Medium", baseRentSingle: 390, baseRentShared: 240, baseRentDorm: 170, monthlyTransit: 20, groceriesBase: 180 },
  Udine: { tier: "Medium", baseRentSingle: 380, baseRentShared: 230, baseRentDorm: 160, monthlyTransit: 20, groceriesBase: 180 },
  Ferrara: { tier: "Medium", baseRentSingle: 380, baseRentShared: 240, baseRentDorm: 170, monthlyTransit: 20, groceriesBase: 180 },
  Parma: { tier: "Medium", baseRentSingle: 420, baseRentShared: 260, baseRentDorm: 180, monthlyTransit: 22, groceriesBase: 190 },
  Modena: { tier: "Medium", baseRentSingle: 420, baseRentShared: 260, baseRentDorm: 180, monthlyTransit: 22, groceriesBase: 190 },
  Siena: { tier: "Medium", baseRentSingle: 410, baseRentShared: 260, baseRentDorm: 180, monthlyTransit: 20, groceriesBase: 190 },
  Perugia: { tier: "Medium", baseRentSingle: 360, baseRentShared: 230, baseRentDorm: 160, monthlyTransit: 20, groceriesBase: 180 },
  Ancona: { tier: "Medium", baseRentSingle: 370, baseRentShared: 230, baseRentDorm: 160, monthlyTransit: 20, groceriesBase: 180 },
  Macerata: { tier: "Medium", baseRentSingle: 340, baseRentShared: 210, baseRentDorm: 150, monthlyTransit: 18, groceriesBase: 170 },
  Camerino: { tier: "Medium", baseRentSingle: 320, baseRentShared: 190, baseRentDorm: 140, monthlyTransit: 15, groceriesBase: 165 },
  Urbino: { tier: "Medium", baseRentSingle: 350, baseRentShared: 220, baseRentDorm: 150, monthlyTransit: 18, groceriesBase: 170 },
  "L'Aquila": { tier: "Medium", baseRentSingle: 330, baseRentShared: 200, baseRentDorm: 150, monthlyTransit: 18, groceriesBase: 170 },
  Viterbo: { tier: "Medium", baseRentSingle: 340, baseRentShared: 210, baseRentDorm: 150, monthlyTransit: 18, groceriesBase: 170 },

  // Low Tier (Southern & Island Cities)
  Naples: { tier: "Low", baseRentSingle: 350, baseRentShared: 220, baseRentDorm: 160, monthlyTransit: 20, groceriesBase: 160 },
  Bari: { tier: "Low", baseRentSingle: 340, baseRentShared: 210, baseRentDorm: 150, monthlyTransit: 18, groceriesBase: 160 },
  Palermo: { tier: "Low", baseRentSingle: 300, baseRentShared: 190, baseRentDorm: 150, monthlyTransit: 18, groceriesBase: 150 },
  Messina: { tier: "Low", baseRentSingle: 280, baseRentShared: 180, baseRentDorm: 140, monthlyTransit: 15, groceriesBase: 150 },
  Catania: { tier: "Low", baseRentSingle: 300, baseRentShared: 190, baseRentDorm: 150, monthlyTransit: 18, groceriesBase: 155 },
  Salerno: { tier: "Low", baseRentSingle: 320, baseRentShared: 200, baseRentDorm: 150, monthlyTransit: 18, groceriesBase: 160 },
  Caserta: { tier: "Low", baseRentSingle: 280, baseRentShared: 180, baseRentDorm: 140, monthlyTransit: 16, groceriesBase: 150 },
  Lecce: { tier: "Low", baseRentSingle: 300, baseRentShared: 190, baseRentDorm: 150, monthlyTransit: 15, groceriesBase: 155 },
  Foggia: { tier: "Low", baseRentSingle: 280, baseRentShared: 180, baseRentDorm: 140, monthlyTransit: 15, groceriesBase: 150 },
  "Reggio Calabria": { tier: "Low", baseRentSingle: 270, baseRentShared: 170, baseRentDorm: 140, monthlyTransit: 15, groceriesBase: 150 },
  Cosenza: { tier: "Low", baseRentSingle: 260, baseRentShared: 160, baseRentDorm: 130, monthlyTransit: 15, groceriesBase: 145 },
  Catanzaro: { tier: "Low", baseRentSingle: 270, baseRentShared: 170, baseRentDorm: 140, monthlyTransit: 15, groceriesBase: 150 },
  Potenza: { tier: "Low", baseRentSingle: 280, baseRentShared: 180, baseRentDorm: 140, monthlyTransit: 15, groceriesBase: 150 },
  Sassari: { tier: "Low", baseRentSingle: 290, baseRentShared: 180, baseRentDorm: 140, monthlyTransit: 16, groceriesBase: 155 },
  Cagliari: { tier: "Low", baseRentSingle: 330, baseRentShared: 210, baseRentDorm: 150, monthlyTransit: 18, groceriesBase: 160 },
  Teramo: { tier: "Low", baseRentSingle: 290, baseRentShared: 180, baseRentDorm: 140, monthlyTransit: 15, groceriesBase: 155 },
  Campobasso: { tier: "Low", baseRentSingle: 280, baseRentShared: 170, baseRentDorm: 135, monthlyTransit: 15, groceriesBase: 150 },
};

// Regional DSU Agency mapping (using verified MUR AY 2026/27 DD n. 175 national minimum €7,171.11 fuori sede reference; regional calls vary)
const REGION_DSU: Record<string, { agency: string; annualStipend: number }> = {
  Lombardy: { agency: "DSU Lombardia / EDISU Pavia", annualStipend: 7171 },
  Lazio: { agency: "LazioDiSCo", annualStipend: 7171 },
  "Emilia-Romagna": { agency: "ER.GO", annualStipend: 7171 },
  Veneto: { agency: "ESU (Padova / Venezia / Verona)", annualStipend: 7171 },
  Piedmont: { agency: "EDISU Piemonte", annualStipend: 7171 },
  Tuscany: { agency: "DSU Toscana", annualStipend: 7171 },
  Liguria: { agency: "ALiSEO Liguria", annualStipend: 7171 },
  Campania: { agency: "ADISURC Campania", annualStipend: 7171 },
  Sicily: { agency: "ERSU (Palermo / Messina / Catania)", annualStipend: 7171 },
  Apulia: { agency: "ADISU Puglia", annualStipend: 7171 },
  "Friuli-Venezia Giulia": { agency: "ARDiS FVG", annualStipend: 7171 },
  Marche: { agency: "ERDIS Marche", annualStipend: 7171 },
  Umbria: { agency: "ADiSU Umbria", annualStipend: 7171 },
  Calabria: { agency: "Centro Residenziale UNICAL / Reggio", annualStipend: 7171 },
  Abruzzo: { agency: "ADSU (L'Aquila / Teramo / Chieti)", annualStipend: 7171 },
  "Trentino-Alto Adige": { agency: "Opera Universitaria Trento", annualStipend: 7171 },
  Sardinia: { agency: "ERSU (Cagliari / Sassari)", annualStipend: 7171 },
};

// Application fee parser helper
function getApplicationFee(slug: string): number {
  const c = (callsData as any[]).find((x) => resolveCanonicalUniversitySlug(x.university_slug) === slug);
  if (!c || !c.fee) return 30; // standard default
  const s = String(c.fee).toLowerCase();
  if (s.includes("free") || s.includes("no fee") || s === "0") return 0;
  const num = parseInt(s.replace(/[^\d]/g, ""), 10);
  return isNaN(num) ? 30 : num;
}

// Build list of all 47 universities
const ALL_UNIVERSITIES: UniversityCostItem[] = (universitiesData as any[])
  .map((u) => {
    const profile = CITY_PROFILES[u.city] || {
      tier: "Medium" as const,
      baseRentSingle: 380,
      baseRentShared: 240,
      baseRentDorm: 170,
      monthlyTransit: 20,
      groceriesBase: 180,
    };

    const regDsu = REGION_DSU[u.region] || { agency: "Regional DSU Agency", annualStipend: 7171 };
    const appFee = getApplicationFee(u.slug);

    // Standard tuition estimate: Polytechs/top north €2800-€3890; general €1500-€2600; south €1000-€1800
    let standardTuition = 2200;
    if (u.slug.includes("polimi") || u.slug.includes("polito")) standardTuition = 3890;
    else if (u.slug.includes("bologna") || u.slug.includes("padua") || u.slug.includes("sapienza")) standardTuition = 2800;
    else if (profile.tier === "Low") standardTuition = 1400;

    return {
      slug: u.slug,
      name: u.name,
      city: u.city,
      region: u.region,
      tier: profile.tier,
      applicationFeeEur: appFee,
      annualTuitionStandardEur: standardTuition,
      annualTuitionWithDsuEur: 156, // Fixed statutory regional stamp duty in Italy
      dsuAgency: regDsu.agency,
      annualDsuStipendEur: regDsu.annualStipend,
      baseRentSingle: profile.baseRentSingle,
      baseRentShared: profile.baseRentShared,
      baseRentDorm: profile.baseRentDorm,
      monthlyTransit: profile.monthlyTransit,
      groceriesBase: profile.groceriesBase,
    };
  })
  .sort((a, b) => a.name.localeCompare(b.name));

function CostCalculator() {
  // Selected University & Inputs
  const [selectedSlug, setSelectedSlug] = useState<string>("polimi");
  const [degreeLevel, setDegreeLevel] = useState<"bachelors" | "masters">("masters");
  const [roomType, setRoomType] = useState<"single" | "shared" | "dorm">("shared");
  const [hasScholarship, setHasScholarship] = useState<boolean>(true);
  const [foodLifestyle, setFoodLifestyle] = useState<"home" | "mixed">("home");
  const [currency, setCurrency] = useState<"EUR" | "BDT">("BDT");
  const [exchangeRate, setExchangeRate] = useState<number>(132); // 1 EUR = ~132 BDT (indicative rate, AY 2026/28 verified)
  const [activeTab, setActiveTab] = useState<"monthly" | "prearrival" | "settlement" | "roi">("monthly");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [tableSearch, setTableSearch] = useState<string>("");
  const [tableTierFilter, setTableTierFilter] = useState<string>("all");

  const uni = useMemo(() => {
    return ALL_UNIVERSITIES.find((u) => u.slug === selectedSlug) || ALL_UNIVERSITIES[0]!;
  }, [selectedSlug]);

  // Monthly breakdown calculation
  const monthlyRent = useMemo(() => {
    if (roomType === "single") return uni.baseRentSingle;
    if (roomType === "dorm") return uni.baseRentDorm;
    return uni.baseRentShared;
  }, [uni, roomType]);

  const monthlyFood = useMemo(() => {
    return foodLifestyle === "home" ? uni.groceriesBase : uni.groceriesBase + 100;
  }, [uni, foodLifestyle]);

  const monthlyTransit = uni.monthlyTransit;
  const monthlySimInternet = 15; // Mobile SIM + Home Wifi share
  const monthlyPersonalMisc = 60; // Incidentals, study materials, laundry

  // Monthly breakdown calculation — all costs in EUR
  const totalMonthlyLivingCostEur = monthlyRent + monthlyFood + monthlyTransit + monthlySimInternet + monthlyPersonalMisc;

  // Convert to BDT using indicative exchange rate (1 EUR = 132 BDT)
  // Rate is static/indicative; do not present as live market rate
  const totalMonthlyLivingCostBdt = Math.round(totalMonthlyLivingCostEur * exchangeRate);

  // DSU Scholarship benefit
  const annualDsuStipend = uni.annualDsuStipendEur;
  const monthlyDsuBenefitEur = Math.round(annualDsuStipend / 12); // ~€650/mo equivalent

  // Net cost after scholarship = total living cost minus scholarship portion
  // Scholarship covers tuition fee (€156/yr) + stipend; we offset the living cost portion
  const netMonthlyCostWithScholarshipEur = Math.max(0, totalMonthlyLivingCostEur - (hasScholarship ? monthlyDsuBenefitEur : 0));
  const netMonthlyCostWithScholarshipBdt = Math.round(netMonthlyCostWithScholarshipEur * exchangeRate);

  // Percentage breakdown for visual progress bar — guard against division by zero
  const costTotal = totalMonthlyLivingCostEur;
  const pctRent = costTotal > 0 ? Math.round((monthlyRent / costTotal) * 100) : 0;
  const pctFood = costTotal > 0 ? Math.round((monthlyFood / costTotal) * 100) : 0;
  const pctTransit = costTotal > 0 ? Math.round((monthlyTransit / costTotal) * 100) : 0;
  const pctSim = costTotal > 0 ? Math.round((monthlySimInternet / costTotal) * 100) : 0;
  // Misc is whatever remains to reach 100%
  const pctMisc = costTotal > 0 ? Math.max(0, 100 - (pctRent + pctFood + pctTransit + pctSim)) : 0;

  // Pre-arrival costs in Bangladesh
  const preArrivalItems = useMemo(
    () => [
      { name: `${uni.name} Application Fee`, eur: uni.applicationFeeEur, bdt: uni.applicationFeeEur * exchangeRate },
      { name: "IELTS Academic Exam (British Council / IDP)", eur: 190, bdt: 25000 },
      { name: "CIMEA Statement of Verification & Comparability", eur: 200, bdt: 200 * exchangeRate },
      { name: "Ministry Legalisation & Certified Italian Translation", eur: 150, bdt: 20000 },
      { name: "Italian Embassy National Visa Fee (Type D)", eur: 50, bdt: 6600 },
      { name: "VFS Global Appointment & Biometric Service Fee", eur: 45, bdt: 6000 },
      { name: "International Medical Travel Insurance (90 Days)", eur: 120, bdt: 15800 },
      { name: "One-Way Flight Ticket (Dhaka → Italy)", eur: 550, bdt: 72000 },
    ],
    [uni, exchangeRate]
  );

  const totalPreArrivalEur = useMemo(() => preArrivalItems.reduce((acc, it) => acc + it.eur, 0), [preArrivalItems]);
  const totalPreArrivalBdt = useMemo(() => preArrivalItems.reduce((acc, it) => acc + it.bdt, 0), [preArrivalItems]);

  // Landing & Settlement Month 1
  const settlementItems = useMemo(
    () => [
      { name: "Apartment Security Deposit (usually 2 months)", eur: monthlyRent * 2 },
      { name: "First Month Advance Rent", eur: monthlyRent },
      { name: "Permesso di Soggiorno (Residence Permit Postal Kit)", eur: 118 },
      { name: "Codice Fiscale (Italian Tax Identification Number)", eur: 0 },
      { name: "Italian SIM Card & Initial High-Speed Plan Activation", eur: 15 },
      { name: "Public Student Transit Card Issuance", eur: 10 },
      { name: "Italian National Health Service (SSN Healthcare Card)", eur: hasScholarship ? 150 : 700 },
    ],
    [monthlyRent, hasScholarship]
  );

  const totalSettlementEur = useMemo(() => settlementItems.reduce((acc, it) => acc + it.eur, 0), [settlementItems]);

  // Currency Formatter
  const formatMoney = (eur: number) => {
    if (currency === "BDT") {
      const bdt = Math.round(eur * exchangeRate);
      return `BDT ${bdt.toLocaleString("en-US")}`;
    }
    return `€ ${eur.toLocaleString("en-US")}`;
  };

  // Universities filtering
  const tableFiltered = useMemo(() => {
    return ALL_UNIVERSITIES.filter((u) => {
      if (tableTierFilter !== "all" && u.tier !== tableTierFilter) return false;
      if (tableSearch.trim()) {
        const q = tableSearch.toLowerCase();
        return u.name.toLowerCase().includes(q) || u.city.toLowerCase().includes(q) || u.region.toLowerCase().includes(q);
      }
      return true;
    });
  }, [tableSearch, tableTierFilter]);

  // Prefilled WhatsApp consultation URL
  const waBudgetMsg = encodeURIComponent(
    `Hello Euro-Bangla Student Helpline! I used your Italy Cost Calculator for ${uni.name} (${uni.city}). My estimated monthly budget is ${formatMoney(
      hasScholarship ? netMonthlyCostWithScholarshipEur : totalMonthlyLivingCostEur
    )} with DSU scholarship. Could you please review my profile and guide me on application requirements and scholarships?`
  );
  const waBudgetUrl = `${BRAND.whatsappUrl}?text=${waBudgetMsg}`;

  return (
    <div className="relative mx-auto max-w-7xl px-4 py-8 sm:py-12 space-y-10 pb-28 overflow-x-hidden">
      <Ambient3DBackdrop variant="warm" className="-z-10" />
      {/* 1. HERO & INTERACTIVE HEADER */}
      <DepthSection className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-card via-muted/30 to-primary/5 p-6 sm:p-10 shadow-soft">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-3.5 py-1 text-xs font-bold text-primary">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              <span>Indicative Budget Planner (Verify Official Calls)</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground leading-tight">
              Study in Italy Cost & Scholarship Calculator
            </h1>

            <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
              Estimate your planning budget across all <strong>47 Italian public universities</strong>: indicative tuition &amp;
              living ranges, pre-departure visa steps, and <strong>regional DSU offset estimates (MUR AY 2026/27 national minimum €7,171.11/yr fuori sede; exact regional amounts depend on ISEE &amp; active calls)</strong>.
            </p>

            {/* Quick Feature Metric Badges */}
            <div className="pt-2 flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-xl bg-background/80 border border-border/70 px-3 py-1 font-semibold text-foreground">
                🏛️ 47 Public Universities Covered
              </span>
              <span className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 font-bold text-emerald-800 dark:text-emerald-300">
                💰 Regional DSU Tuition Waiver (ISEE)
              </span>
              <span className="rounded-xl bg-primary/10 border border-primary/20 px-3 py-1 font-bold text-primary">
                💶 MUR Min. €7,171/yr Reference (Fuori Sede)
              </span>
            </div>
          </div>

          {/* Currency Switcher Card */}
          <div className="shrink-0 w-full sm:w-auto rounded-2xl border border-border/80 bg-card p-3 shadow-sm space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground text-center sm:text-left">
              Select Currency
            </p>
            <div className="flex items-center rounded-xl bg-muted/60 p-1 border border-border/50">
              <button
                type="button"
                onClick={() => setCurrency("BDT")}
                className={`flex-1 sm:flex-none rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                  currency === "BDT"
                    ? "bg-primary text-primary-foreground shadow-xs scale-102"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                BDT (৳ Taka)
              </button>
              <button
                type="button"
                onClick={() => setCurrency("EUR")}
                className={`flex-1 sm:flex-none rounded-lg px-4 py-2 text-xs font-bold transition-all ${
                  currency === "EUR"
                    ? "bg-primary text-primary-foreground shadow-xs scale-102"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                EUR (€ Euro)
              </button>
            </div>

            {currency === "BDT" && (
              <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-1 px-1">
                <span>1 EUR = {exchangeRate} BDT</span>
                <button
                  type="button"
                  onClick={() => {
                    const r = prompt("Enter custom exchange rate (BDT per EUR):", exchangeRate.toString());
                    if (r && !isNaN(parseFloat(r))) setExchangeRate(parseFloat(r));
                  }}
                  className="text-primary hover:underline font-bold inline-flex items-center gap-1"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Adjust</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </DepthSection>

      {/* 2. MAIN INTERACTIVE CALCULATOR ENGINE */}
      <ScrollReveal>
      <div className="grid gap-8 lg:grid-cols-[1.15fr_1.35fr]">
        {/* LEFT COLUMN: Input Configuration Hub */}
        <div className="space-y-6">
          <div className="rounded-3xl border border-border/80 bg-card p-6 shadow-soft space-y-5">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h2 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-primary font-black text-xs">
                  1
                </span>
                <span>Select University & Living Preferences</span>
              </h2>
              <span className="text-xs font-bold text-primary">{uni.city} ({uni.tier} Tier)</span>
            </div>

            {/* University Selection Dropdown */}
            <div>
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide block mb-1.5">
                Target Italian University ({ALL_UNIVERSITIES.length} Available)
              </label>
              <select
                value={selectedSlug}
                onChange={(e) => setSelectedSlug(e.target.value)}
                className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary shadow-2xs cursor-pointer"
              >
                {ALL_UNIVERSITIES.map((u) => (
                  <option key={u.slug} value={u.slug}>
                    {u.name} — {u.city} ({u.tier} Cost Tier)
                  </option>
                ))}
              </select>
            </div>

            {/* University Campus Snapshot Card with Micro-Interactions */}
            {(() => {
              const uniImg = getUniversityImage(uni.slug);
              return (
                <div className="group relative h-36 w-full overflow-hidden rounded-2xl border border-border/80 bg-muted shadow-2xs">
                  <img
                    src={uniImg.campusImage}
                    alt={uniImg.alt}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=600&q=80";
                    }}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between text-white text-xs">
                    <div>
                      <p className="font-extrabold text-sm drop-shadow-md truncate max-w-[260px]">
                        {uni.name}
                      </p>
                      <p className="text-[11px] text-white/80 font-medium">
                        📍 {uni.city}, {uni.region}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold shadow-xs ${
                        uni.tier === "High"
                          ? "bg-rose-500/90 text-white"
                          : uni.tier === "Medium"
                          ? "bg-amber-500/90 text-white"
                          : "bg-emerald-600/90 text-white"
                      }`}
                    >
                      {uni.tier} Cost City
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* University Fee & Regional DSU Snapshot */}
            <div className="rounded-2xl border border-border/70 bg-muted/40 p-3.5 text-xs space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground font-medium">Application Portal Fee:</span>
                <span className="font-bold text-foreground">
                  {uni.applicationFeeEur === 0 ? "Free Application (€0)" : `€${uni.applicationFeeEur} (~${formatMoney(uni.applicationFeeEur)})`}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground font-medium">Tuition with DSU Scholarship:</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">€156 / year (100% Waived)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground font-medium">Standard Tuition (Without DSU):</span>
                <span className="font-semibold text-foreground">~{formatMoney(uni.annualTuitionStandardEur)} / year</span>
              </div>
              <div className="flex justify-between items-center border-t border-border/60 pt-2">
                <span className="text-muted-foreground font-medium">Regional Welfare Agency:</span>
                <span className="font-bold text-primary">{uni.dsuAgency}</span>
              </div>
            </div>

            {/* Degree Level Segmented Control */}
            <div>
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide block mb-1.5">
                Degree Level
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDegreeLevel("masters")}
                  className={`rounded-xl border py-2.5 px-3 text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    degreeLevel === "masters"
                      ? "border-primary bg-primary/10 text-primary shadow-2xs"
                      : "border-border bg-card text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <span>🏛️ Master's Degree (2 Years)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDegreeLevel("bachelors")}
                  className={`rounded-xl border py-2.5 px-3 text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                    degreeLevel === "bachelors"
                      ? "border-primary bg-primary/10 text-primary shadow-2xs"
                      : "border-border bg-card text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <span>🎓 Bachelor's Degree (3 Years)</span>
                </button>
              </div>
            </div>

            {/* Accommodation Style Cards */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide">
                  Accommodation Style
                </label>
                <span className="text-[11px] text-muted-foreground">Includes bills & heating</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setRoomType("shared")}
                  className={`rounded-2xl border p-3 text-center transition-all card-hover-lift ${
                    roomType === "shared"
                      ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary/40"
                      : "border-border bg-card text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <span className="text-xl">🛌</span>
                  <p className="text-xs font-bold mt-1 text-foreground">Shared Room</p>
                  <p className="text-[11px] font-semibold text-primary mt-0.5">~{formatMoney(uni.baseRentShared)}/mo</p>
                  <span className="inline-block mt-1 rounded bg-muted px-1.5 py-0.2 text-[9px] font-bold text-muted-foreground">
                    Most Popular
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRoomType("single")}
                  className={`rounded-2xl border p-3 text-center transition-all card-hover-lift ${
                    roomType === "single"
                      ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary/40"
                      : "border-border bg-card text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <span className="text-xl">🚪</span>
                  <p className="text-xs font-bold mt-1 text-foreground">Single Room</p>
                  <p className="text-[11px] font-semibold text-primary mt-0.5">~{formatMoney(uni.baseRentSingle)}/mo</p>
                  <span className="inline-block mt-1 rounded bg-muted px-1.5 py-0.2 text-[9px] font-bold text-muted-foreground">
                    Private Flat
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRoomType("dorm")}
                  className={`rounded-2xl border p-3 text-center transition-all card-hover-lift ${
                    roomType === "dorm"
                      ? "border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary/40"
                      : "border-border bg-card text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <span className="text-xl">🏢</span>
                  <p className="text-xs font-bold mt-1 text-foreground">DSU Dorm</p>
                  <p className="text-[11px] font-semibold text-primary mt-0.5">~{formatMoney(uni.baseRentDorm)}/mo</p>
                  <span className="inline-block mt-1 rounded bg-emerald-500/10 px-1.5 py-0.2 text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
                    Subsidized
                  </span>
                </button>
              </div>
            </div>

            {/* DSU Regional Scholarship Benefit Card */}
            <div className="rounded-2xl border-2 border-emerald-500/30 bg-emerald-500/5 p-4 transition-all">
              <label className="flex items-start gap-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasScholarship}
                  onChange={(e) => setHasScholarship(e.target.checked)}
                  className="mt-1 h-5 w-5 rounded border-emerald-500 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-foreground">
                      Apply for DSU Regional Scholarship? (Recommended)
                    </span>
                    <span className="rounded-full bg-emerald-500/20 px-2 py-0.2 text-[10px] font-black text-emerald-800 dark:text-emerald-300">
                      Saves ~€7,800/yr!
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Based on family income criteria (ISEE Parificato &lt; €27,000). Provides a <strong>100% university tuition fee waiver</strong>,
                    a direct bank transfer grant of <strong>{formatMoney(uni.annualDsuStipendEur)}/year</strong>, and <strong>1 free meal per day</strong> at university canteens.
                  </p>
                </div>
              </label>
            </div>

            {/* Food Lifestyle */}
            <div>
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide block mb-1.5">
                Food & Grocery Lifestyle
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFoodLifestyle("home")}
                  className={`rounded-xl border p-2.5 text-xs font-bold transition-all text-left ${
                    foodLifestyle === "home"
                      ? "border-primary bg-primary/10 text-primary shadow-2xs"
                      : "border-border bg-card text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <p className="text-foreground font-bold">🍳 Home Cooking</p>
                  <p className="text-[11px] font-normal text-muted-foreground mt-0.5">~{formatMoney(uni.groceriesBase)}/mo (Supermarket)</p>
                </button>
                <button
                  type="button"
                  onClick={() => setFoodLifestyle("mixed")}
                  className={`rounded-xl border p-2.5 text-xs font-bold transition-all text-left ${
                    foodLifestyle === "mixed"
                      ? "border-primary bg-primary/10 text-primary shadow-2xs"
                      : "border-border bg-card text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <p className="text-foreground font-bold">🍕 Mixed / Dining Out</p>
                  <p className="text-[11px] font-normal text-muted-foreground mt-0.5">~{formatMoney(uni.groceriesBase + 100)}/mo</p>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Real-Time Results & Animated Breakdowns */}
        <div className="space-y-6">
          {/* Key Hero Output Card (Live Animated Financial Benchmark) */}
          <div className="rounded-3xl border border-primary/25 bg-gradient-to-br from-card via-card to-primary/5 p-6 shadow-soft space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  Net Estimated Student Budget
                </span>
                <p className="text-xs text-muted-foreground">
                  Location: <strong className="text-foreground">{uni.name} ({uni.city})</strong>
                </p>
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary border border-primary/20">
                {uni.tier} Cost Tier Campus
              </span>
            </div>

            {/* Large Figure Display */}
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <div>
                <div className="text-3xl sm:text-4xl md:text-5xl font-black text-foreground tracking-tight">
                  {formatMoney(hasScholarship ? netMonthlyCostWithScholarshipEur : totalMonthlyLivingCostEur)}
                  <span className="text-sm sm:text-base font-bold text-muted-foreground"> / month</span>
                </div>
                {hasScholarship ? (
                  <p className="mt-1 text-xs sm:text-sm font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <Check className="h-4 w-4" />
                    <span>Offset by ~{formatMoney(monthlyDsuBenefitEur)}/month DSU Scholarship living grant!</span>
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Estimated monthly living cost without regional scholarship subsidy.
                  </p>
                )}
              </div>

              <div className="text-left sm:text-right text-xs text-muted-foreground">
                <span>Gross Monthly Living: </span>
                <strong className="text-foreground">{formatMoney(totalMonthlyLivingCostEur)}</strong>
              </div>
            </div>

            {/* Visual Segmented Progress Bar */}
            <div className="space-y-2 pt-2">
              <div className="flex justify-between text-[11px] font-bold text-muted-foreground">
                <span>Living Budget Allocation</span>
                <span>100% Breakdown</span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-muted flex shadow-inner">
                <div
                  style={{ width: `${pctRent}%` }}
                  title={`Rent: ${pctRent}%`}
                  className="bg-blue-600 transition-all duration-500"
                />
                <div
                  style={{ width: `${pctFood}%` }}
                  title={`Food: ${pctFood}%`}
                  className="bg-emerald-600 transition-all duration-500"
                />
                <div
                  style={{ width: `${pctTransit}%` }}
                  title={`Transit: ${pctTransit}%`}
                  className="bg-amber-500 transition-all duration-500"
                />
                <div
                  style={{ width: `${pctSim}%` }}
                  title={`SIM & Data: ${pctSim}%`}
                  className="bg-purple-600 transition-all duration-500"
                />
                <div
                  style={{ width: `${pctMisc}%` }}
                  title={`Personal: ${pctMisc}%`}
                  className="bg-rose-500 transition-all duration-500"
                />
              </div>

              {/* Progress Bar Legend */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] pt-1">
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-blue-600"></span>
                  <span className="text-muted-foreground">Rent ({pctRent}%)</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-600"></span>
                  <span className="text-muted-foreground">Food ({pctFood}%)</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500"></span>
                  <span className="text-muted-foreground">Transit ({pctTransit}%)</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-purple-600"></span>
                  <span className="text-muted-foreground">SIM ({pctSim}%)</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500"></span>
                  <span className="text-muted-foreground">Personal ({pctMisc}%)</span>
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Navigation Tabs for Deep-Dive Breakdown */}
          <div className="luxury-glass-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab("monthly")}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    activeTab === "monthly"
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  📅 Monthly Living
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("prearrival")}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    activeTab === "prearrival"
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  ✈️ Pre-Departure (BD)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("settlement")}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    activeTab === "settlement"
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  🧳 Month 1 Settlement
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("roi")}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                    activeTab === "roi"
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-muted-foreground hover:bg-muted"
                  }`}
                >
                  💰 DSU ROI & Savings
                </button>
              </div>
            </div>

            {/* TAB CONTENT 1: Monthly Living Breakdown */}
            {activeTab === "monthly" && (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>Expense Item</span>
                  <span>Estimated Cost</span>
                </div>
                <div className="divide-y divide-border/60 text-xs">
                  <div className="py-2.5 flex justify-between items-center">
                    <div>
                      <p className="font-bold text-foreground">🏠 Rent & Utilities ({roomType})</p>
                      <p className="text-[11px] text-muted-foreground">Electricity, heating, water & building charges</p>
                    </div>
                    <span className="font-bold text-foreground">{formatMoney(monthlyRent)}</span>
                  </div>
                  <div className="py-2.5 flex justify-between items-center">
                    <div>
                      <p className="font-bold text-foreground">🥗 Groceries & Meals ({foodLifestyle === "home" ? "Home Cooking" : "Mixed"})</p>
                      <p className="text-[11px] text-muted-foreground">Supermarket purchases (rice, chicken, vegetables, dairy)</p>
                    </div>
                    <span className="font-bold text-foreground">{formatMoney(monthlyFood)}</span>
                  </div>
                  <div className="py-2.5 flex justify-between items-center">
                    <div>
                      <p className="font-bold text-foreground">🚇 City Student Transit Pass</p>
                      <p className="text-[11px] text-muted-foreground">Unlimited monthly metro, tram, and city bus rides</p>
                    </div>
                    <span className="font-bold text-foreground">{formatMoney(monthlyTransit)}</span>
                  </div>
                  <div className="py-2.5 flex justify-between items-center">
                    <div>
                      <p className="font-bold text-foreground">📱 SIM Card & 5G Data Plan</p>
                      <p className="text-[11px] text-muted-foreground">High-speed data (Iliad / Fastweb / Vodafone) + home WiFi</p>
                    </div>
                    <span className="font-bold text-foreground">{formatMoney(monthlySimInternet)}</span>
                  </div>
                  <div className="py-2.5 flex justify-between items-center">
                    <div>
                      <p className="font-bold text-foreground">☕ Personal, Study & Incidentals</p>
                      <p className="text-[11px] text-muted-foreground">Coffee, stationery, laundry, social leisure</p>
                    </div>
                    <span className="font-bold text-foreground">{formatMoney(monthlyPersonalMisc)}</span>
                  </div>
                </div>

                <div className="rounded-xl bg-muted/50 p-3 text-xs flex justify-between items-center font-bold">
                  <span>Total Monthly Expenditure:</span>
                  <span className="text-primary text-sm">{formatMoney(totalMonthlyLivingCostEur)}</span>
                </div>
              </div>
            )}

            {/* TAB CONTENT 2: Pre-Departure Costs (In Bangladesh) */}
            {activeTab === "prearrival" && (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>Official Requirement / Service</span>
                  <span>Cost (BDT / EUR)</span>
                </div>
                <div className="divide-y divide-border/60 text-xs">
                  {preArrivalItems.map((item, idx) => (
                    <div key={idx} className="py-2 flex justify-between items-center">
                      <span className="font-medium text-foreground">{item.name}</span>
                      <span className="font-bold text-foreground">
                        {currency === "BDT" ? `BDT ${item.bdt.toLocaleString("en-US")}` : `€ ${item.eur}`}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-primary/10 p-3 text-xs flex justify-between items-center font-bold text-primary">
                  <span>Total Pre-Departure Budget:</span>
                  <span className="text-sm">
                    {currency === "BDT" ? `BDT ${totalPreArrivalBdt.toLocaleString("en-US")}` : `€ ${totalPreArrivalEur}`}
                  </span>
                </div>

                {/* Embassy Bank Solvency Notice */}
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
                  <p className="font-bold">⚠️ Embassy Bank Solvency Invariant:</p>
                  <p className="mt-1 leading-relaxed">
                    For <strong>AY 2026–2027 and 2027–2028 university-enrolment student visas</strong>, official MAECI guidance specifies minimum financial resources of <strong>€10,179.85 per year</strong> (demonstrated for the first year for multi-year courses; other visa categories or cycles may differ). Complementarily, the VFS Global Bangladesh checklist requires <strong>applicant and sponsor personal bank statements covering the previous 12 months</strong>, supporting proof of financial solvency, justifiable sources of funds, and repatriation funds (which may be demonstrated through a return ticket). Disclose any scholarship, as receiving or expecting a DSU award does <strong>not</strong> exempt you from proving financial means. Confirm acceptable sponsor categories with Embassy/VFS (the 10 June 2026 Embassy notice and the VFS checklist differ on sponsor scope, and the notice&apos;s 30 November 2026 date was a historical deadline for that cycle). This is <em>not</em> an expense paid to anyone; it remains your personal money.
                  </p>
                </div>
              </div>
            )}

            {/* TAB CONTENT 3: Month 1 Settlement in Italy */}
            {activeTab === "settlement" && (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>Settlement Milestone</span>
                  <span>First-Month Cost</span>
                </div>
                <div className="divide-y divide-border/60 text-xs">
                  {settlementItems.map((item, idx) => (
                    <div key={idx} className="py-2 flex justify-between items-center">
                      <span className="font-medium text-foreground">{item.name}</span>
                      <span className="font-bold text-foreground">{formatMoney(item.eur)}</span>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-muted/60 p-3 text-xs flex justify-between items-center font-bold">
                  <span>Total Month 1 Settlement:</span>
                  <span className="text-primary text-sm">{formatMoney(totalSettlementEur)}</span>
                </div>

                <p className="text-[11px] text-muted-foreground">
                  💡 <em>Note:</em> The apartment security deposit (typically 2 months of rent) is fully refundable at the end of your tenancy.
                </p>
              </div>
            )}

            {/* TAB CONTENT 4: DSU ROI & Annual Savings */}
            {activeTab === "roi" && (
              <div className="space-y-3 animate-in fade-in duration-200">
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3">
                  <h3 className="font-extrabold text-sm text-emerald-900 dark:text-emerald-200">
                    🏆 Annual Financial Return on Investment (DSU Scholarship)
                  </h3>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Annual University Tuition Waived:</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        ~{formatMoney(uni.annualTuitionStandardEur - 156)} / year
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Direct Cash Stipend in Bank:</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        {formatMoney(uni.annualDsuStipendEur)} / year
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Subsidized Canteen Meals (1 free/day):</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        ~{formatMoney(1800)} / year value
                      </span>
                    </div>
                    <div className="border-t border-emerald-500/30 pt-2 flex justify-between items-center font-black text-sm text-emerald-900 dark:text-emerald-200">
                      <span>Total Annual Scholarship Value:</span>
                      <span>~{formatMoney(uni.annualTuitionStandardEur - 156 + uni.annualDsuStipendEur + 1800)}</span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">
                  Italian public education under the DSU regional welfare system represents one of the highest value-for-money higher education paths globally,
                  relieving students of massive international student tuition debt.
                </p>
              </div>
            )}

            {/* Direct Advisor Evaluation CTA */}
            <div className="border-t border-border/60 pt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground text-center sm:text-left">
                Need guidance on preparing your DSU ISEE Parificato or bank solvency statement?
              </p>
              <a
                href={waBudgetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl wa-brand-btn px-4 py-2 text-xs font-bold text-white shadow-xs transition shrink-0"
              >
                <WhatsAppIcon className="h-4 w-4" />
                <span>Get Free Budget Assessment</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* 3. ALL 47 UNIVERSITIES COMPARATIVE EXPENSE DIRECTORY */}
      <section className="rounded-3xl border border-border/80 bg-card p-6 sm:p-8 shadow-soft space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/60 pb-5">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-primary">
              <Building2 className="h-4 w-4" />
              <span>Comparative Cost Directory</span>
            </div>
            <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              All 47 Italian Public Universities Expense Matrix
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground max-w-2xl">
              Compare application fees, standard tuition fees, DSU regional scholarship support, and estimated monthly living costs across all Italian university campuses.
            </p>
          </div>

          {/* Controls: Search, Tier Filter & View Mode */}
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={tableTierFilter}
              onChange={(e) => setTableTierFilter(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs"
            >
              <option value="all">All Cost Tiers</option>
              <option value="High">High Cost (Milan, Rome, Bologna...)</option>
              <option value="Medium">Medium Cost (Turin, Padua, Genoa...)</option>
              <option value="Low">Low Cost (Naples, Bari, Sicily...)</option>
            </select>

            <div className="relative">
              <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-muted-foreground" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => setTableSearch(e.target.value)}
                placeholder="Search university or city..."
                className="rounded-xl border border-border bg-background pl-8 pr-3 py-1.5 text-xs font-medium text-foreground focus:outline-none focus:ring-1 focus:ring-primary shadow-2xs w-48 sm:w-56"
              />
            </div>

            <div className="flex rounded-xl bg-muted p-1 border border-border/60">
              <button
                type="button"
                onClick={() => setViewMode("cards")}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                  viewMode === "cards" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground"
                }`}
              >
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                  viewMode === "table" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground"
                }`}
              >
                Table
              </button>
            </div>
          </div>
        </div>

        {/* VIEW 1: Grid Cards View */}
        {viewMode === "cards" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tableFiltered.map((item) => {
              const isSelected = item.slug === selectedSlug;
              const monthlyEst = item.baseRentShared + item.groceriesBase + item.monthlyTransit + 75;
              const img = getUniversityImage(item.slug);

              return (
                <div
                  key={item.slug}
                  className={`group relative flex flex-col justify-between rounded-2xl border p-4 transition-all card-hover-lift ${
                    isSelected
                      ? "border-primary bg-primary/5 shadow-md ring-2 ring-primary/30"
                      : "border-border/80 bg-background/60 hover:border-primary/40"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground">
                          <span>📍 {item.city}</span>
                          <span>·</span>
                          <span>{item.region}</span>
                        </div>
                        <h3 className="mt-1 text-sm font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                          {item.name}
                        </h3>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          item.tier === "High"
                            ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20"
                            : item.tier === "Medium"
                            ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                            : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                        }`}
                      >
                        {item.tier} Tier
                      </span>
                    </div>

                    {/* Metrics snapshot */}
                    <div className="grid grid-cols-2 gap-2 text-xs rounded-xl bg-card p-2.5 border border-border/60">
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">App Fee</p>
                        <p className="font-bold text-foreground">
                          {item.applicationFeeEur === 0 ? "€0 Free" : `€${item.applicationFeeEur}`}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Tuition (DSU)</p>
                        <p className="font-bold text-emerald-700 dark:text-emerald-400">€156 / yr</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Living Budget</p>
                        <p className="font-bold text-foreground">~{formatMoney(monthlyEst)}/mo</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">DSU Agency</p>
                        <p className="font-semibold text-primary truncate" title={item.dsuAgency}>
                          {item.dsuAgency}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-border/50 pt-3">
                    <Link
                      to="/universities/$slug"
                      params={{ slug: item.slug }}
                      className="text-xs font-bold text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
                    >
                      <span>University Guide</span>
                      <ArrowRight className="h-3 w-3" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSlug(item.slug);
                        window.scrollTo({ top: 320, behavior: "smooth" });
                      }}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
                        isSelected
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground"
                      }`}
                    >
                      {isSelected ? "Active ✓" : "Calculate"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* VIEW 2: Data Table View */}
        {viewMode === "table" && (
          <div className="overflow-x-auto rounded-2xl border border-border/80">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-muted/60 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">University</th>
                  <th className="px-3 py-3">City & Region</th>
                  <th className="px-3 py-3">Cost Tier</th>
                  <th className="px-3 py-3">Application Fee</th>
                  <th className="px-3 py-3">Tuition (With DSU)</th>
                  <th className="px-3 py-3">Tuition (Standard)</th>
                  <th className="px-3 py-3">Est. Monthly Living</th>
                  <th className="px-3 py-3">DSU Agency</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {tableFiltered.map((item) => {
                  const isSelected = item.slug === selectedSlug;
                  const monthlyTotal = item.baseRentShared + item.groceriesBase + item.monthlyTransit + 75;
                  return (
                    <tr
                      key={item.slug}
                      className={`hover:bg-muted/40 transition ${isSelected ? "bg-primary/5 font-semibold" : ""}`}
                    >
                      <td className="px-4 py-3 font-bold text-foreground">
                        {item.name}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        {item.city}, {item.region}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            item.tier === "High"
                              ? "bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20"
                              : item.tier === "Medium"
                              ? "bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20"
                              : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
                          }`}
                        >
                          {item.tier} Cost
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        {item.applicationFeeEur === 0 ? (
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold">€0 Free</span>
                        ) : (
                          `€${item.applicationFeeEur}`
                        )}
                      </td>
                      <td className="px-3 py-3 text-emerald-700 dark:text-emerald-400 font-bold">
                        €156 / yr
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">
                        ~{formatMoney(item.annualTuitionStandardEur)}
                      </td>
                      <td className="px-3 py-3 font-semibold text-foreground">
                        ~{formatMoney(monthlyTotal)}/mo
                      </td>
                      <td className="px-3 py-3 text-muted-foreground text-[11px]">
                        {item.dsuAgency}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSlug(item.slug);
                            window.scrollTo({ top: 320, behavior: "smooth" });
                          }}
                          className={`rounded-xl px-3 py-1 text-[11px] font-bold transition ${
                            isSelected
                              ? "bg-primary text-primary-foreground shadow-2xs"
                              : "bg-secondary text-primary hover:bg-primary hover:text-primary-foreground"
                          }`}
                        >
                          {isSelected ? "Active ✓" : "Calculate"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </ScrollReveal>
    </div>
  );
}
