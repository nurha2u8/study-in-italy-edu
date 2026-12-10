import facts from "./uni-facts.json";
import cities from "./city-life.json";

export interface UniFacts {
  slug: string;
  founded: number | null;
  about: string | null;
  housing_url: string | null;
  intl_office_url: string | null;
  sources: string[];
}

export interface RentRangeObj {
  single_room?: string;
  shared_room?: string;
  studio_apartment?: string;
  utilities?: string;
}

export interface PartTimeJobsObj {
  legal_hours?: string;
  hourly_wage?: string;
  common_roles?: string[];
  work_permit_info?: string;
}

export interface SimProvider {
  name: string;
  highlight?: string;
  price?: string;
  features?: string;
}

export interface CityLife {
  city: string;
  transit: {
    operator: string | null;
    operator_url: string | null;
    student_pass: string | null;
    how_to_get: string | null;
  } | null;
  agenzia_entrate: { office: string | null; url: string | null } | null;
  questura: { address: string | null; url: string | null } | null;
  rent_range: string | RentRangeObj | null;
  part_time_jobs: string | PartTimeJobsObj | null;
  sim_cards?: {
    recommended_providers: SimProvider[];
    how_to_buy?: string;
  } | null;
  health_insurance?: {
    public_ssn?: {
      name: string;
      cost: string;
      payment_method: string;
      benefits: string;
    };
    private_wai?: {
      name: string;
      cost: string;
      benefits: string;
    };
  } | null;
  trc_permesso?: {
    legal_deadline: string;
    kit_location: string;
    costs: string[];
    process_steps: string[];
  } | null;
  sources: string[];
}

export const uniFacts = (slug: string) => (facts as UniFacts[]).find((f) => f.slug === slug);
export const cityLife = (city: string) => (cities as CityLife[]).find((c) => c.city.toLowerCase() === city.toLowerCase() || city.toLowerCase().includes(c.city.toLowerCase()));

/** Date the student-life research was last checked against official sources. */
export const FACTS_CHECKED_ON = "2026-12-02";

/** Nationwide facts that apply in every city (official sources linked). */
export const NATIONAL = {
  sim: [
    { name: "Iliad (Top recommendation for students)", url: "https://www.iliad.it/" },
    { name: "TIM", url: "https://www.tim.it/" },
    { name: "Vodafone", url: "https://www.vodafone.it/" },
    { name: "WindTre", url: "https://www.windtre.it/" },
    { name: "Fastweb Mobile", url: "https://www.fastweb.it/" },
    { name: "ho. Mobile", url: "https://www.ho-mobile.it/" },
  ],
  codiceFiscaleUrl: "https://www.agenziaentrate.gov.it/portale/web/english/information-for-specific-categories-of-non-residents/tax-code-for-non-residents",
  permessoUrl: "https://www.portaleimmigrazione.it/",
  universitalyUrl: "https://www.universitaly.it/",
  ssnUrl: "https://www.salute.gov.it/portale/temi/p2_6.jsp?area=Assistenza%20sanitaria&id=1149",
  workRule:
    "Non-EU students with a valid study residence permit (Permesso di Soggiorno per motivi di studio) are legally entitled to work up to 20 hours per week during semesters and up to 40 hours per week during holidays, for a maximum of 1,040 hours per year (Presidential Decree 394/1999 & D.Lgs. 286/98).",
  jobTypes: [
    "University '150 ore' paid collaborations (library, IT lab, welcome desk) – €9 to €11/hr tax-free directly from university",
    "Food & parcel delivery (Deliveroo, Just Eat, Glovo) – flexible schedule",
    "Restaurants, cafés, trattorias & hotels (waiter, barista, kitchen assistant)",
    "Private English tutoring and school coaching (€15 - €25/hr)",
    "Retail, supermarket stocking & logistics warehouse work",
    "Seasonal festival, exhibition & trade fair staffing",
  ],
};