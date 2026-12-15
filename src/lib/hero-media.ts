/**
 * Route → hero media (T16).
 *
 * Every hero card is one full-bleed rounded card: this file decides which photo or video fills it,
 * where its focal point sits and how strong the scrim must be for white text to stay AA-legible.
 *
 * All media comes from design-reference-assets/ and is served from public/media/editorial/.
 * Each top-level page has its own asset; no two top-level pages share one. Guide detail pages
 * use the six assets no top-level page uses first, then reuse topic-matched assets (listed in
 * GUIDE_REUSE_NOTE) until new assets are supplied.
 */
import { EDITORIAL_IMAGES, HERO_MEDIA, type EditorialImageAsset } from "@/data/editorial-assets";

export type ScrimStrength = "soft" | "medium" | "strong";

export interface HeroMediaAsset {
  kind: "image" | "video";
  /** Image source, or the poster for a video. */
  image: string;
  srcSet?: string | undefined;
  /** Video source (kind "video" only). */
  video?: string | undefined;
  /** CSS object-position: keeps the subject in frame on narrow and wide cards. */
  position: string;
  scrim: ScrimStrength;
  /** Empty when the photo is decorative (the heading already says what the page is). */
  alt: string;
  /** The mood the asset was chosen for, kept for the audit table. */
  vibe: string;
}

const photo = (
  asset: EditorialImageAsset,
  position: string,
  scrim: ScrimStrength,
  vibe: string,
): HeroMediaAsset => ({ kind: "image", image: asset.src, srcSet: asset.srcSet, position, scrim, alt: "", vibe });

/** Historic university-town loop from design-reference-assets (copied as -historic-university-town.mp4). */
export const HISTORIC_TOWN_VIDEO: HeroMediaAsset = {
  kind: "video",
  image: "/media/editorial/eurobangla-historic-university-town.webp",
  srcSet:
    "/media/editorial/eurobangla-historic-university-town-sm.webp 640w, /media/editorial/eurobangla-historic-university-town.webp 1280w",
  video: "/media/editorial/eurobangla-historic-university-town.mp4",
  position: "50% 50%",
  scrim: "medium",
  alt: "",
  vibe: "Slow walk through a historic Italian university town",
};

export const ITALY_HERO_VIDEO: HeroMediaAsset = {
  kind: "video",
  image: HERO_MEDIA.poster.src,
  srcSet: HERO_MEDIA.poster.srcSet,
  video: HERO_MEDIA.videoUrl,
  position: "50% 55%",
  scrim: "medium",
  alt: "",
  vibe: "Golden-hour Italian old town: the arrival, the promise",
};

const E = EDITORIAL_IMAGES;

export const ROUTE_HERO_MEDIA: Record<string, HeroMediaAsset> = {
  "/": ITALY_HERO_VIDEO,
  "/universities": HISTORIC_TOWN_VIDEO,
  "/finder": photo(E.computerScienceLab, "55% 55%", "strong", "Hands-on lab: matching skills to programmes"),
  "/deadlines": photo(E.applicationDeadlines, "58% 60%", "strong", "Quiet desk by a window: calm before the deadline"),
  "/cents-seat-tracker": photo(E.centsExam, "70% 55%", "strong", "Exam hall concentration"),
  "/scholarships": photo(E.scholarshipLibrary, "58% 55%", "medium", "Library study: earning support"),
  "/cost-calculator": photo(E.scholarshipFinancialPlanning, "45% 65%", "strong", "Calculator and notebook: planning the budget"),
  "/erasmus": photo(E.italianTrainJourney, "30% 55%", "medium", "Train through Tuscany: European mobility"),
  "/cities": photo(E.studentCityExploration, "32% 55%", "medium", "Walking a university city's arcades"),
  "/regions": photo(E.italianTownSunset, "50% 45%", "medium", "Regional rooftops at sunset"),
  "/guides": photo(E.universityLibrary, "50% 50%", "medium", "Vaulted reading room: step-by-step knowledge"),
  "/blog": photo(E.italianFoodCulture, "55% 60%", "medium", "Shared table: stories of student life"),
  "/subjects": photo(E.universityLectureHall, "50% 55%", "medium", "Lecture hall: the subjects themselves"),
  "/map": photo(E.studentTransport, "62% 50%", "medium", "Tram stop: getting around Italy"),
  "/checklist": photo(E.studentVisaDocuments, "55% 60%", "strong", "Documents laid out: getting the file ready"),
  "/eligibility": photo(E.applicationWorkspace, "50% 65%", "strong", "Application desk: checking the fit"),
  "/reviews": photo(E.studentLifeItaly, "55% 60%", "medium", "Students together in a piazza"),
  "/consultation": photo(E.admissionsConsultation, "60% 50%", "strong", "One-to-one conversation with an adviser"),
  "/privacy-policy": photo(E.universityGarden, "50% 55%", "medium", "Quiet university garden: calm and trust"),
  "/terms": photo(E.universityCampus, "50% 50%", "medium", "Formal campus courtyard"),
  "/login": photo(E.studentArrivalItaly, "75% 50%", "medium", "Arriving with a suitcase: entering your space"),
  "/student": photo(E.graduationSuccess, "62% 60%", "medium", "Graduates walking out: progress"),
  "/visitors": photo(E.campusLifeOutdoor, "50% 45%", "medium", "Busy campus courtyard: who visits"),
};

/** Guide detail pages: the six assets no top-level page uses come first. */
const GUIDE_MEDIA: Record<string, HeroMediaAsset> = {
  accommodation: photo(E.studentAccommodation, "50% 55%", "strong", "Student room with a view"),
  culture: photo(E.studentKitchen, "42% 55%", "medium", "Cooking together: everyday Italian life"),
  "health-insurance": photo(E.studentWellbeing, "45% 65%", "medium", "Relaxing on the lawn: wellbeing"),
  "phd-in-italy": photo(E.universityResearch, "40% 55%", "medium", "Research lab"),
  "offer-letter": photo(E.graduationCeremony, "50% 60%", "medium", "Gowns in the cloister: an offer becomes real"),
  "bank-sim-jobs": photo(E.universitySports, "50% 60%", "medium", "Campus lawn game: settling into a routine"),
};

/** Topic fallbacks for the remaining guides (shared with a top-level page; new assets needed). */
const GUIDE_TOPIC: Record<string, HeroMediaAsset> = {
  "declaration-of-value-dov": ROUTE_HERO_MEDIA["/consultation"]!,
  "apply-cimea": ROUTE_HERO_MEDIA["/consultation"]!,
  "what-is-cimea": ROUTE_HERO_MEDIA["/consultation"]!,
  "how-to-contact-universities": ROUTE_HERO_MEDIA["/consultation"]!,
  "student-visa": ROUTE_HERO_MEDIA["/checklist"]!,
  "application-requirements-documents": ROUTE_HERO_MEDIA["/checklist"]!,
  "cover-letter-visa": ROUTE_HERO_MEDIA["/checklist"]!,
  "dummy-air-ticket": ROUTE_HERO_MEDIA["/checklist"]!,
  "apply-through-portal": ROUTE_HERO_MEDIA["/eligibility"]!,
  "europass-cv": ROUTE_HERO_MEDIA["/eligibility"]!,
  "cover-letter-offer-letter": ROUTE_HERO_MEDIA["/eligibility"]!,
  "codice-fiscale": ROUTE_HERO_MEDIA["/login"]!,
  "permesso-di-soggiorno": ROUTE_HERO_MEDIA["/login"]!,
  "airport-to-city": ROUTE_HERO_MEDIA["/login"]!,
  "post-arrival-health-permesso": ROUTE_HERO_MEDIA["/login"]!,
  "train-pass": ROUTE_HERO_MEDIA["/map"]!,
  "scholarship-dsu": ROUTE_HERO_MEDIA["/cost-calculator"]!,
};

export const GUIDE_REUSE_NOTE = Object.keys(GUIDE_TOPIC);

export function guideHeroMedia(slug: string): HeroMediaAsset {
  return GUIDE_MEDIA[slug] ?? GUIDE_TOPIC[slug] ?? ROUTE_HERO_MEDIA["/guides"]!;
}

/** Per-university pages use that university's own campus photo. */
export function campusHeroMedia(src: string, alt: string): HeroMediaAsset {
  return { kind: "image", image: src, position: "50% 45%", scrim: "medium", alt, vibe: "The university's own campus" };
}

export function routeHeroMedia(routePath: string): HeroMediaAsset {
  return ROUTE_HERO_MEDIA[routePath] ?? ROUTE_HERO_MEDIA["/universities"]!;
}
