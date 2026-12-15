/**
 * Embassy of Italy in Dhaka — language rule for the study visa (University pre-enrolment).
 *
 * Single source for every page, the chatbot and the checklist, so the rule is stated the same way everywhere.
 * University admission rules (MOI, TOEFL, Duolingo, programme-specific scores) live in requirements.json and
 * programme-requirements.json and are a separate check; never mix the two.
 *
 * Sources (read 14 December 2026):
 * - Embassy checklist "Check-list for STUDY visa (University pre-enrolment)", item 6 "Language certification
 *   (if not already verified by the University with report on Universitaly)": certificate not older than two
 *   years before the visa application date; B2 or higher for Italian/other European languages, or a score of at
 *   least 6 for English (only IELTS accepted). Embassy copy last modified 15 July 2026; the VFS Global copy
 *   "_updated" (last modified 23 October 2025) carries the same wording, including the Universitaly clause; the older VFS
 *   copy (last modified 31 July 2025) has the same two-year, IELTS-only rule without that clause.
 * - Embassy notice of 10 June 2026: certificates from globally recognised institutes or universities that state
 *   the four skills. It does not name other English tests as substitutes for IELTS.
 *
 * Validity: TWO years. Do not change it to one year unless a newer official checklist says so; record that
 * document's URL and date here when it does.
 */

export const EMBASSY_CHECKLIST_URL =
  "https://ambdhaka.esteri.it/wp-content/uploads/2026/07/Study-University-pre-enrolment.pdf";
export const VFS_CHECKLIST_URL =
  "https://visa.vfsglobal.com/one-pager/italy/bangladesh/english/pdf/STUDY-VISA-University-pre-enrolment_updated.pdf";
export const EMBASSY_NOTICE_URL =
  "https://ambdhaka.esteri.it/it/news/dall_ambasciata/2026/06/comunicato-avviso-per-i-richiedenti-visto-per-studio/";

export const EMBASSY_IELTS_MIN = "6.0";
export const EMBASSY_CERT_MAX_AGE = "two years";

export const EMBASSY_LANGUAGE = {
  /** Short label for chips, steps and checklist lines. */
  short: "IELTS 6.0 for the visa (Embassy of Italy in Dhaka), not older than two years",
  heading: "Visa language rule: IELTS 6.0 (Embassy of Italy in Dhaka)",
  rule:
    "Unless your university has verified your language level and recorded a report on Universitaly, your visa file needs an IELTS certificate with a score of at least 6.0. For English, the Embassy accepts only IELTS. The certificate must not be older than two years on the date you apply for the visa.",
  otherLanguages:
    "For courses taught in Italian or another European language, the certificate must show level B2 or higher.",
  exception:
    "A separate certificate may not be needed only when your university has verified your language level and recorded that report on Universitaly. An MOI accepted for admission, an offer letter, conditional admission, an MOI upload or a university website mentioning MOI does not count as that record.",
  notice:
    "The Embassy's notice of 10 June 2026 also asks that language certificates come from globally recognised institutes or universities and clearly state oral comprehension, written comprehension, speaking and writing. This does not make TOEFL, PTE, Duolingo or other English tests acceptable in place of IELTS.",
  moiRisk:
    "Admission and visa are separate checks. A university accepting MOI for admission does not mean the Embassy will accept it. Applying with MOI only, without the university's language verification recorded on Universitaly, is high-risk. No one can guarantee a visa.",
} as const;

/** The full rule as one paragraph, for places that show a single block of text. */
export const EMBASSY_LANGUAGE_SUMMARY = [
  EMBASSY_LANGUAGE.rule,
  EMBASSY_LANGUAGE.exception,
  EMBASSY_LANGUAGE.notice,
  EMBASSY_LANGUAGE.moiRisk,
].join(" ");

export const EMBASSY_LANGUAGE_BN = {
  rule:
    "ইতালীয় দূতাবাস, ঢাকার স্টাডি ভিসা চেকলিস্ট (আইটেম ৬): বিশ্ববিদ্যালয় যদি আপনার ভাষার দক্ষতা যাচাই করে Universitaly-তে রিপোর্ট না দিয়ে থাকে, তাহলে ভিসা ফাইলে কমপক্ষে ৬.০ স্কোরের IELTS সনদ লাগবে। ইংরেজির ক্ষেত্রে দূতাবাস শুধুমাত্র IELTS গ্রহণ করে। ভিসা আবেদনের তারিখে সনদটি দুই বছরের বেশি পুরোনো হওয়া চলবে না।",
  exception:
    "আলাদা সনদ লাগবে না কেবল তখনই, যখন বিশ্ববিদ্যালয় আপনার ভাষার দক্ষতা যাচাই করে Universitaly-তে রিপোর্ট দিয়েছে। ভর্তির জন্য MOI গ্রহণ, অফার লেটার, শর্তসাপেক্ষ ভর্তি বা MOI আপলোড — এগুলো সেই রিপোর্ট নয়।",
  notice:
    "১০ জুন ২০২৬-এর দূতাবাস নোটিশ অনুযায়ী সনদটি বিশ্বব্যাপী স্বীকৃত প্রতিষ্ঠান বা বিশ্ববিদ্যালয় থেকে হতে হবে এবং তাতে মৌখিক বোঝা (শোনা), লিখিত বোঝা (পড়া), বলা এবং লেখা — চারটি দক্ষতা স্পষ্টভাবে উল্লেখ থাকতে হবে। এর মানে এই নয় যে IELTS-এর বদলে TOEFL, PTE বা অন্য পরীক্ষা চলবে।",
  moiRisk:
    "ভর্তির শর্ত আলাদা। বিশ্ববিদ্যালয় ভর্তির জন্য MOI নিলেও দূতাবাস তা মেনে নেবে — এমন নয়। Universitaly-তে বিশ্ববিদ্যালয়ের ভাষা-যাচাইয়ের রিপোর্ট ছাড়া শুধু MOI দিয়ে আবেদন করা উচ্চ ঝুঁকিপূর্ণ। কেউ ভিসার নিশ্চয়তা দিতে পারে না।",
} as const;
