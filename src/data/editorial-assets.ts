/**
 * Verified editorial visual assets generated in design-reference-assets/
 * and optimized into public/media/editorial/.
 * Every path here maps 1:1 to an existing file on disk.
 */

export interface EditorialImageAsset {
  src: string;
  smSrc: string;
  srcSet: string;
  width: 1376;
  height: 768;
  alt: string;
}

function img(slug: string, alt: string): EditorialImageAsset {
  const src = `/media/editorial/${slug}.webp`;
  const smSrc = `/media/editorial/${slug}-sm.webp`;
  return {
    src,
    smSrc,
    srcSet: `${smSrc} 768w, ${src} 1376w`,
    width: 1376,
    height: 768,
    alt,
  };
}

export const HERO_MEDIA = {
  videoUrl: "/media/editorial/eurobangla-italy-hero.mp4",
  poster: img(
    "eurobangla-italy-hero",
    "Historic Italian university town and campus skyline at golden hour",
  ),
} as const;

export const EDITORIAL_IMAGES = {
  universityCampus: img(
    "eurobangla-university-campus",
    "Classic Italian public university campus courtyard and stone architecture",
  ),
  studentLifeItaly: img(
    "eurobangla-student-life-italy",
    "International students collaborating on campus in Italy",
  ),
  scholarshipLibrary: img(
    "eurobangla-scholarship-library",
    "Historic Italian university library supporting DSU scholarship students",
  ),
  applicationDeadlines: img(
    "eurobangla-application-deadlines",
    "University admissions planning desk with intake calendar",
  ),
  centsExam: img(
    "eurobangla-cents-exam",
    "Student preparing for the online CISIA CEnT-S @CASA examination",
  ),
  studentCityExploration: img(
    "eurobangla-student-city-exploration",
    "Students walking through a historic Italian university city",
  ),
  graduationSuccess: img(
    "eurobangla-graduation-success",
    "Graduating students celebrating academic success in Italy",
  ),
  admissionsConsultation: img(
    "eurobangla-admissions-consultation",
    "One-on-one Italian university admissions consultation session",
  ),
  universityLibrary: img(
    "eurobangla-university-library",
    "Quiet university reading room with academic study resources",
  ),
  italianTownSunset: img(
    "eurobangla-italian-town-sunset",
    "Italian university town illuminated at sunset",
  ),
  studentAccommodation: img(
    "eurobangla-student-accommodation",
    "Bright student apartment room in an Italian university city",
  ),
  campusLifeOutdoor: img(
    "eurobangla-campus-life-outdoor",
    "Students gathered outdoors in a sunlit Italian university courtyard",
  ),
  studentTransport: img(
    "eurobangla-student-transport",
    "Student commuting by tram in an Italian city",
  ),
  italianFoodCulture: img(
    "eurobangla-italian-food-culture",
    "Italian cafe and everyday student food culture",
  ),
  studentVisaDocuments: img(
    "eurobangla-student-visa-documents",
    "Passport, CIMEA, and Italian student visa application documents",
  ),
  scholarshipFinancialPlanning: img(
    "eurobangla-scholarship-financial-planning",
    "Student reviewing DSU scholarship budget and stipend planning",
  ),
  universityLectureHall: img(
    "eurobangla-university-lecture-hall",
    "Students attending a lecture in an Italian university hall",
  ),
  universityResearch: img(
    "eurobangla-university-research",
    "Researchers working inside an Italian university laboratory",
  ),
  graduationCeremony: img(
    "eurobangla-graduation-ceremony",
    "Italian university graduation ceremony celebration",
  ),
  studentKitchen: img(
    "eurobangla-student-kitchen",
    "Shared student residence kitchen in Italy",
  ),
  italianTrainJourney: img(
    "eurobangla-italian-train-journey",
    "Regional train travelling across Italian university regions",
  ),
  studentWellbeing: img(
    "eurobangla-student-wellbeing",
    "Student enjoying outdoor balance and wellbeing in Italy",
  ),
  applicationWorkspace: img(
    "eurobangla-application-workspace",
    "Organized laptop workspace for Universitaly and university applications",
  ),
  universitySports: img(
    "eurobangla-university-sports",
    "University campus sports and student recreation",
  ),
  computerScienceLab: img(
    "eurobangla-computer-science-lab",
    "Computer science and engineering lab at an Italian university",
  ),
  universityGarden: img(
    "eurobangla-university-garden",
    "Green courtyard garden on an Italian university campus",
  ),
  studentArrivalItaly: img(
    "eurobangla-student-arrival-italy",
    "International student arriving in Italy for university orientation",
  ),
} as const;
