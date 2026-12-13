import { createServerFn } from "@tanstack/react-start";
import unis from "@/data/universities.json";
import reqs from "@/data/requirements.json";
import { callAgentRouter } from "@/lib/agentrouter";
import { checkRateLimit, SECURITY_TIERS, getClientIpFromContext, validatePayloadSize } from "@/lib/rate-limiter";

type Lvl = { gpa: string | null; ielts: string | null; other_english: string | null; tests: string | null; ielts_nblt?: string | null };
type Req = { slug: string; bachelor: Lvl; master: Lvl; notes?: string | null; sources?: string[] };
type Uni = { slug: string; name: string; city: string; website: string };

export type Fit = "strong" | "possible" | "unclear" | "unlikely";
export type EligibilityMatch = {
  slug: string;
  university: string;
  city: string;
  fit: Fit;
  explanation: string;
  gaps: string;
  published: Lvl;
  sources: string[];
};

// Input validation: bounds and sensible defaults
const MAX_GPA_SCALE = 100;
const MIN_SCORE = 1;
const MAX_SCORE = 9; // IELTS highest band

export type EligibilityInput = {
  level: "bachelor" | "master";
  gpa: string;
  scale: string;
  english: string;
  score: string;
  nblt: string;
  background: string;
};

// Validate that GPA/scale produce a reasonable ratio
function isValidGpaRatio(gpa: string, scale: string): boolean {
  const gpaNum = parseFloat(gpa);
  const scaleNum = Math.max(1, parseFloat(scale) || 4);
  const ratio = gpaNum / scaleNum;
  return !isNaN(ratio) && ratio >= 0 && ratio <= 5;
}

// Validate IELTS score is in valid range
function isValidIeltsScore(score: string): boolean {
  const s = parseFloat(score);
  return !isNaN(s) && s >= MIN_SCORE && s <= MAX_SCORE;
}

const s = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n);

function parseStudentRatio(gpaStr: string, scaleStr: string): number | null {
  const gpa = parseFloat(gpaStr.replace(/,/g, "."));
  if (isNaN(gpa) || gpa <= 0) return null;
  const scale = parseFloat(scaleStr.replace(/,/g, ".")) || 4.0;
  return gpa / scale;
}

function parseIelts(scoreStr: string): number | null {
  const s = parseFloat(scoreStr.replace(/,/g, "."));
  return isNaN(s) || s < 1 || s > 9 ? null : s;
}

function extractReqIelts(publishedIelts: string | null): number | null {
  if (!publishedIelts) return null;
  const match = publishedIelts.match(/\b([5-8]\.?[05]?)\b/);
  return match ? parseFloat(match[1]!) : null;
}

function evaluateLocalEligibility(
  data: EligibilityInput,
  rows: Req[],
  uniMap: Map<string, Uni>
): EligibilityMatch[] {
  const studentRatio = parseStudentRatio(data.gpa, data.scale);
  const studentIelts = parseIelts(data.score);
  const hasMoi = /moi|medium of instruction/i.test(data.english) || /moi/i.test(data.score);

  const matches: EligibilityMatch[] = [];

  for (const row of rows) {
    const u = uniMap.get(row.slug);
    if (!u) continue;
    const pub = row[data.level];
    const reqIelts = extractReqIelts(pub.ielts);

    let fit: Fit = "unclear";
    let explanation = "";
    let gaps = "";

    const englishPassed = studentIelts !== null && reqIelts !== null
      ? studentIelts >= reqIelts
      : (hasMoi || studentIelts !== null);

    const englishFailed = studentIelts !== null && reqIelts !== null && studentIelts < reqIelts;

    if (englishFailed) {
      fit = "unlikely";
      explanation = `Your IELTS score (${studentIelts}) is below the published minimum of ${reqIelts}.`;
      gaps = `Aim for at least IELTS ${reqIelts} before applying to this institution.`;
    } else if (studentRatio !== null && studentRatio < 0.55) {
      fit = "unlikely";
      explanation = `Your GPA (${data.gpa}/${data.scale || 4}) is under 55% of your grading scale, which is lower than the grade minimums universities usually publish.`;
      gaps = "Check this programme's call: the university decides how it evaluates your record.";
    } else if (englishPassed && (studentRatio === null || studentRatio >= 0.70)) {
      fit = "strong";
      explanation = studentIelts && reqIelts
        ? `Your IELTS ${studentIelts} meets the required ${reqIelts} standard, and your academic GPA is competitive.`
        : `We found no published number for ${u.name} that your inputs fall below. The programme's call may set others.`;
      gaps = "Check programme syllabus for specific subject prerequisite ECTS credits.";
    } else if (studentRatio !== null && studentRatio >= 0.60) {
      fit = "possible";
      explanation = `Your academic profile is in the possible range for admission evaluation at ${u.name}.`;
      gaps = pub.ielts ? `Ensure your official English test certificate meets the ${pub.ielts} standard.` : "Verify exact requirements on the official portal.";
    } else {
      fit = "unclear";
      explanation = `${u.name} does not publish university-wide numbers we can compare with your inputs.`;
      gaps = "Confirm specific entry prerequisites on the official university portal.";
    }

    matches.push({
      slug: u.slug,
      university: u.name,
      city: u.city,
      fit,
      explanation,
      gaps,
      published: pub,
      sources: row.sources?.length ? row.sources : [u.website],
    });
  }

  const order: Record<Fit, number> = { strong: 0, possible: 1, unclear: 2, unlikely: 3 };
  matches.sort((a, b) => order[a.fit] - order[b.fit]);

  return matches.slice(0, 15);
}

export const checkEligibility = createServerFn({ method: "POST" })
  .validator((d: EligibilityInput): EligibilityInput => {
    const level = d?.level === "bachelor" ? "bachelor" : "master";
    return {
      level,
      gpa: s(d?.gpa, 20),
      scale: s(d?.scale, 20),
      english: s(d?.english, 40),
      score: s(d?.score, 40),
      nblt: s(d?.nblt, 10),
      background: s(d?.background, 400),
    } as EligibilityInput;
  })
  .handler(async ({ data }): Promise<{ matches: EligibilityMatch[]; error: string | null }> => {
    try {
      if (!validatePayloadSize(data, 8192)) {
        return { matches: [], error: "Request payload exceeds allowed limit." };
      }

      const clientIp = await getClientIpFromContext();
      const limit = checkRateLimit(clientIp, SECURITY_TIERS.GENERAL_FUNCTIONS);
      if (!limit.allowed) {
        return {
          matches: [],
          error: `Too many eligibility requests. Please wait ${limit.retryAfterSeconds} seconds before trying again.`,
        };
      }

      if (!data.gpa && !data.score) {
        return { matches: [], error: "Please enter at least your GPA/CGPA or your English score (e.g. IELTS 6.5)." };
      }

      const uniMap = new Map((unis as Uni[]).map((u) => [u.slug, u]));
      const rows = (reqs as Req[]).filter((r) => uniMap.has(r.slug));

      // If LOVABLE_API_KEY is available, try the AI comparison
      const key = process.env["LOVABLE_API_KEY"];
      if (key) {
        try {
          const catalog = rows.map((r, id) => {
            const l = r[data.level];
            return `${id}|${uniMap.get(r.slug)!.name}|GPA: ${l.gpa ?? "not published"}|IELTS: ${l.ielts ?? "not published"}|IELTS no band less than: ${l.ielts_nblt ?? "not published"}|Other English: ${l.other_english ?? "not published"}|Tests: ${l.tests ?? "not published"}`;
          }).join("\n");

          const student = `Target degree: ${data.level === "bachelor" ? "Bachelor's" : "Master's"}\nGPA/CGPA: ${data.gpa || "not given"}${data.scale ? ` out of ${data.scale}` : ""}\nEnglish proof: ${data.english || "not given"} ${data.score}\nLowest IELTS band: ${data.nblt || "not given"}\nBackground: ${data.background || "not given"}`;

          const res = await fetch("https://ai.gateway.lovable.dev/v1/responses", {
            method: "POST",
            signal: AbortSignal.timeout(8000),
            headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "X-Lovable-AIG-SDK": "fetch" },
            body: JSON.stringify({
              model: "openai/gpt-6-astra",
              stream: true,
              store: false,
              reasoning: { effort: "low" },
              instructions:
                "You compare an international student's grades and English proof with PUBLISHED Italian university entry requirements. Fit: strong = meets every published numeric requirement; possible = meets some, rest unpublished; unclear = almost nothing published; unlikely = clearly below a published minimum. Pick the 15 most useful universities. explanation: 1-2 plain sentences. gaps: what the student must still check or improve.",
              input: `${student}\n\nRequirements:\n${catalog}`,
              text: {
                format: {
                  type: "json_schema", name: "fit", strict: true,
                  schema: {
                    type: "object", additionalProperties: false, required: ["results"],
                    properties: { results: { type: "array", items: {
                      type: "object", additionalProperties: false, required: ["id", "fit", "explanation", "gaps"],
                      properties: { id: { type: "integer" }, fit: { type: "string", enum: ["strong", "possible", "unclear", "unlikely"] }, explanation: { type: "string" }, gaps: { type: "string" } },
                    } } },
                  },
                },
              },
            }),
          });

          if (res.ok && res.body) {
            const reader = res.body.getReader();
            const dec = new TextDecoder();
            let buf = "", text = "";
            for (;;) {
              const { done, value } = await reader.read();
              if (done) break;
              buf += dec.decode(value, { stream: true });
              let i;
              while ((i = buf.indexOf("\n")) >= 0) {
                const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
                if (!line.startsWith("data:")) continue;
                try {
                  const ev = JSON.parse(line.slice(5).trim());
                  if (ev.type === "response.output_text.delta") text += ev.delta;
                } catch { /* partial */ }
              }
            }
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed?.results) && parsed.results.length > 0) {
              const order: Record<Fit, number> = { strong: 0, possible: 1, unclear: 2, unlikely: 3 };
              const seen = new Set<number>();
              const matches: EligibilityMatch[] = [];
              for (const r of parsed.results) {
                const row = rows[r.id];
                if (!row || seen.has(r.id)) continue;
                seen.add(r.id);
                const u = uniMap.get(row.slug)!;
                matches.push({
                  slug: u.slug,
                  university: u.name,
                  city: u.city,
                  fit: r.fit as Fit,
                  explanation: r.explanation,
                  gaps: r.gaps,
                  published: row[data.level],
                  sources: row.sources?.length ? row.sources : [u.website],
                });
              }
              matches.sort((a, b) => order[a.fit] - order[b.fit]);
              return { matches, error: null };
            }
          }
        } catch (err) {
          console.warn("AI gateway failed, using local eligibility comparison:", err);
        }
      }

      // Pre-evaluate with high-precision deterministic rules
      const localMatches = evaluateLocalEligibility(data, rows, uniMap);

      // Fast AI enrichment with gpt-6.1-sol using pre-filtered candidates
      try {
        const topCandidates = localMatches.slice(0, 12);
        const catalog = topCandidates.map((m, id) => {
          return `${id}|${m.university}|GPA: ${m.published.gpa ?? "none"}|IELTS: ${m.published.ielts ?? "none"}|Fit: ${m.fit}`;
        }).join("\n");
        const student = `Target: ${data.level}\nGPA: ${data.gpa || "N/A"} / ${data.scale || "4"}\nEnglish: ${data.english} ${data.score}\nBackground: ${data.background || "N/A"}`;
        const prompt = `Student:\n${student}\n\nPre-filtered Universities:\n${catalog}\n\nRefine evaluations and return in valid JSON: {"results": [{"id": 0, "fit": "strong"|"possible"|"unclear"|"unlikely", "explanation": "one sentence", "gaps": "one sentence"}]}`;
        const aiText = await callAgentRouter({
          prompt,
          instructions: "Compare student grades with Italian university requirements. fit must be one of: strong, possible, unclear, unlikely. Return strictly JSON.",
          model: process.env["AGENTROUTER_MODEL"] || "gpt-6.1-sol"
        });
        if (aiText) {
          const jsonMatch = aiText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            if (Array.isArray(parsed?.results) && parsed.results.length > 0) {
              const order: Record<Fit, number> = { strong: 0, possible: 1, unclear: 2, unlikely: 3 };
              const seen = new Set<number>();
              const enriched: EligibilityMatch[] = [];
              for (const r of parsed.results) {
                const base = topCandidates[r.id];
                if (!base || seen.has(r.id)) continue;
                seen.add(r.id);
                enriched.push({
                  ...base,
                  fit: (["strong", "possible", "unclear", "unlikely"].includes(r.fit) ? r.fit : base.fit) as Fit,
                  explanation: r.explanation || base.explanation,
                  gaps: r.gaps || base.gaps,
                });
              }
              if (enriched.length > 0) {
                enriched.sort((a, b) => order[a.fit] - order[b.fit]);
                return { matches: enriched, error: null };
              }
            }
          }
        }
      } catch {
        // Fallback cleanly to deterministic local results
      }

      // High quality deterministic eligibility comparison
      return { matches: localMatches, error: null };
    } catch (err) {
      console.error("checkEligibility error:", err);
      return {
        matches: [],
        error: err instanceof Error ? err.message : "Failed to evaluate eligibility.",
      };
    }
  });
