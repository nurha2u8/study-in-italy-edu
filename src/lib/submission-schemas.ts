import { z } from "zod";
import universities from "@/data/universities.json";

const text = (max: number) => z.string().trim().max(max).transform((value) => value.replace(/[<>]/g, "").trim());
const optionalText = (max: number) => text(max).optional();
const optionalEmail = text(200).pipe(z.union([z.literal(""), z.email()])).optional();
const slugs = new Set(universities.map((university) => university.slug));
export const reviewSubmissionSchema = z.object({
  name: text(60).pipe(z.string().min(2)), country: optionalText(60),
  rating: z.number().int().min(1).max(5),
  comment: text(1000).pipe(z.string().min(5)), hp_website: optionalText(100),
}).strict();
export const reportSubmissionSchema = z.object({
  slug: text(100).refine((slug) => slugs.has(slug), "Please choose a listed university."),
  level: z.enum(["any", "bachelors", "masters", "phd"]),
  issue_type: z.enum(["missing", "incorrect", "closed", "link"]),
  programme: optionalText(200), details: text(2000).pipe(z.string().min(5)),
  contact: optionalEmail, hp_website: optionalText(100),
}).strict();
export const consultationSubmissionSchema = z.object({
  name: text(120).pipe(z.string().min(2)),
  phone: text(40).pipe(z.string().regex(/^[+\d\s().-]+$/, "Please enter a valid phone number.")
    .refine((phone) => phone.replace(/\D/g, "").length >= 6, "Please enter a valid phone number.")),
  email: optionalEmail, city: optionalText(120),
  level: z.enum(["Bachelor's", "Master's", "PhD", "Not sure yet"]),
  intake: optionalText(60), last_degree: optionalText(200), cgpa: optionalText(40),
  english_test: optionalText(100), message: optionalText(2000), hp_website: optionalText(100),
}).strict();