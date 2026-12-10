import { createServerFn } from "@tanstack/react-start";
import unis from "@/data/universities.json";
import { callAgentRouter } from "@/lib/agentrouter";
import { checkRateLimit, SECURITY_TIERS, getClientIpFromContext, validatePayloadSize } from "@/lib/rate-limiter";

type Uni = {
  slug: string;
  name: string;
  city: string;
  region: string;
  website: string;
  bachelors?: string[];
  masters?: string[];
  phd?: string[];
  source_url?: string | null;
  verified?: string | null;
};

export type Level = "bachelors" | "masters" | "phd" | "any";

export type Match = {
  programme: string;
  level: string;
  university: string;
  slug: string;
  city: string;
  region: string;
  sourceUrl: string;
  verified: boolean;
  verifiedNote: string | null;
  reason: string;
};

export function isVerified(u: Pick<Uni, "verified">) {
  return !!u.verified && !/not (yet )?verified/i.test(u.verified);
}

function candidates(level: Level, location: string) {
  const loc = location.trim().toLowerCase();
  const levels: Exclude<Level, "any">[] = level === "any" ? ["bachelors", "masters", "phd"] : [level];
  const out: { id: number; programme: string; level: string; u: Uni }[] = [];
  const list = (unis as Uni[]).filter((u) =>
    !loc || /anywhere|any|italy/.test(loc) ||
    [u.city, u.region, u.name].some((s) => s.toLowerCase().includes(loc) || loc.includes(s.toLowerCase())),
  );
  for (const u of list.length ? list : (unis as Uni[])) {
    for (const l of levels) {
      for (const p of u[l] ?? []) {
        out.push({ id: out.length, programme: p, level: l, u });
      }
    }
  }
  return { out, locationMatched: list.length > 0 || !loc };
}

// Stopwords for search tokenization
const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "in", "on", "at", "to", "for", "of", "with",
  "by", "is", "are", "study", "degree", "program", "programme", "i", "want",
  "like", "interested", "courses", "field", "about", "looking"
]);

// Synonym dictionary for study fields
const SYNONYMS: Record<string, string[]> = {
  ai: ["artificial intelligence", "machine learning", "data science", "computer"],
  cs: ["computer science", "software", "informatics", "computing"],
  coding: ["computer science", "software", "programming", "informatics"],
  ml: ["machine learning", "artificial intelligence", "data science"],
  it: ["information technology", "computer", "telecommunications"],
  data: ["data science", "analytics", "statistics", "computer science"],
  business: ["management", "economics", "finance", "marketing", "administration"],
  marketing: ["marketing", "management", "business", "commerce", "brand", "digital", "communication", "consumer"],
  market: ["marketing", "management", "business", "commerce"],
  brand: ["marketing", "brand", "communication", "management"],
  digital: ["marketing", "computer", "data", "media", "management"],
  entrepreneurship: ["business", "management", "innovation", "startup", "entrepreneurship"],
  commerce: ["economics", "finance", "business", "accounting"],
  econ: ["economics", "finance", "business"],
  finance: ["accounting", "economics", "banking", "finance"],
  management: ["business", "administration", "economics", "governance", "marketing"],
  cyber: ["cybersecurity", "security", "computer", "networking"],
  bio: ["biology", "biotechnology", "biomedical", "molecular"],
  biotech: ["biotechnology", "bioengineering", "molecular", "bioinformatics"],
  medicine: ["medical", "surgery", "biomedical", "health", "clinical"],
  health: ["medicine", "biomedical", "environmental health", "nursing"],
  auto: ["automotive", "mechanical", "engineering"],
  civil: ["civil engineering", "structural", "environmental", "architecture"],
  mech: ["mechanical", "mechatronics", "aerospace", "engineering"],
  architecture: ["design", "urban", "landscape", "building"],
  law: ["legal", "governance", "international relations", "policy"],
  pharma: ["pharmacy", "pharmaceutical", "chemistry", "biotechnology"],
  // Bengali keywords
  "মার্কেটিং": ["marketing", "management", "business", "commerce"],
  "মার্কেট": ["marketing", "business", "commerce"],
  "ম্যানেজমেন্ট": ["management", "business", "administration"],
  "বিজনেস": ["business", "management", "commerce"],
  "কম্পিউটার": ["computer science", "software", "informatics"],
  "সিএস": ["computer science", "software", "informatics"],
  "সফটওয়্যার": ["software", "computer science", "programming"],
  "মেডিকেল": ["medicine", "medical", "surgery", "health"],
  "মেডিসিন": ["medicine", "medical", "surgery"],
  "ইঞ্জিনিয়ারিং": ["engineering", "mechanical", "civil", "electronic"],
};

function scoreMatch(progName: string, queryTokens: string[], queryPhrase: string): { score: number; matchedWords: string[] } {
  const normProg = progName.toLowerCase();
  const matchedWords: string[] = [];
  let score = 0;

  // Exact full phrase match
  if (queryPhrase.length > 2 && normProg.includes(queryPhrase)) {
    score += 60;
    matchedWords.push(queryPhrase);
  }

  // Token matches
  for (const token of queryTokens) {
    if (token.length < 2) continue;

    // Direct word boundary match
    const regex = new RegExp(`\\b${token}\\b`, "i");
    if (regex.test(normProg)) {
      score += 25;
      matchedWords.push(token);
    } else if (normProg.includes(token)) {
      score += 12;
      matchedWords.push(token);
    }

    // Synonym matches
    const syns = SYNONYMS[token] ?? [];
    for (const syn of syns) {
      if (normProg.includes(syn)) {
        score += 18;
        matchedWords.push(syn);
      }
    }
  }

  return { score, matchedWords: [...new Set(matchedWords)] };
}

function localMatchCatalog(
  out: { id: number; programme: string; level: string; u: Uni }[],
  interests: string,
  location: string
): { id: number; reason: string }[] {
  const normInterests = interests.toLowerCase().replace(/[^a-z0-9\s\u0980-\u09FF]/g, " ").trim();
  const rawTokens = normInterests.split(/\s+/).filter(Boolean);
  const cleanTokens = rawTokens.filter((t) => !STOPWORDS.has(t));

  const scored: { id: number; score: number; reason: string }[] = [];

  for (const c of out) {
    const { score, matchedWords } = scoreMatch(c.programme, cleanTokens, normInterests);
    if (score > 0) {
      const levelLabel = c.level === "bachelors" ? "Bachelor's" : c.level === "masters" ? "Master's" : "PhD";
      const words = matchedWords.slice(0, 2).join(" & ");
      const reason = words
        ? `Matches your interest in ${words} (${levelLabel} in ${c.u.city}).`
        : `Strong academic match for ${c.programme} at ${c.u.name}.`;
      scored.push({ id: c.id, score, reason });
    }
  }

  // Sort by score descending
  scored.sort((a, b) => b.score - a.score);

  // If we found matches, return up to 12
  if (scored.length > 0) {
    return scored.slice(0, 12).map(({ id, reason }) => ({ id, reason }));
  }

  // Fallback: return top popular/relevant programmes
  return out.slice(0, 10).map((c) => ({
    id: c.id,
    reason: `English-taught ${c.level === "bachelors" ? "Bachelor's" : "Master's"} programme at ${c.u.name} in ${c.u.city}.`,
  }));
}

export const matchProgrammes = createServerFn({ method: "POST" })
  .validator((d: { interests: string; level: Level; location: string }) => {
    const interests = String(d?.interests ?? "").trim().slice(0, 600);
    const level = (["bachelors", "masters", "phd", "any"] as const).includes(d?.level) ? d.level : "any";
    return { interests, level, location: String(d?.location ?? "").slice(0, 100) };
  })
  .handler(async ({ data }): Promise<{ matches: Match[]; note: string | null; error: string | null }> => {
    try {
      if (!validatePayloadSize(data, 8192)) {
        return { matches: [], note: null, error: "Search query payload is too large." };
      }

      const clientIp = await getClientIpFromContext();
      const limit = checkRateLimit(clientIp, SECURITY_TIERS.AI_MATCHING);
      if (!limit.allowed) {
        return {
          matches: [],
          note: null,
          error: `Too many matching requests. Please wait ${limit.retryAfterSeconds} seconds before trying again.`,
        };
      }

      if (!data.interests || data.interests.length < 2) {
        return { matches: [], note: null, error: "Please enter your subject interests (e.g. computer science, business, medicine)." };
      }
      const { out, locationMatched } = candidates(data.level, data.location);
      if (!out.length) return { matches: [], note: null, error: "No programmes listed for that degree level yet." };

      let ids: { id: number; reason: string }[] = [];

      // Check if LOVABLE_API_KEY is configured for AI matching
      const key = process.env["LOVABLE_API_KEY"];
      if (key) {
        try {
          const catalog = out.slice(0, 150).map((c) => `${c.id}|${c.programme}|${c.level}|${c.u.name}|${c.u.city}`).join("\n");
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
                "You match international students to English-taught programmes in Italy. Choose ONLY from the catalog lines given (format id|programme|level|university|city). Return up to 12 best matches for the student's interests, most relevant first, each with a one-sentence reason. Never invent programmes. Return an empty list if nothing fits.",
              input: `Student interests: ${data.interests}\nPreferred location: ${data.location || "anywhere"}\n\nCatalog:\n${catalog}`,
              text: {
                format: {
                  type: "json_schema", name: "matches", strict: true,
                  schema: {
                    type: "object", additionalProperties: false, required: ["matches"],
                    properties: { matches: { type: "array", items: {
                      type: "object", additionalProperties: false, required: ["id", "reason"],
                      properties: { id: { type: "integer" }, reason: { type: "string" } },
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
                const payload = line.slice(5).trim();
                if (payload === "[DONE]") continue;
                try {
                  const ev = JSON.parse(payload);
                  if (ev.type === "response.output_text.delta") text += ev.delta;
                } catch { /* partial */ }
              }
            }
            const parsed = JSON.parse(text);
            if (Array.isArray(parsed?.matches) && parsed.matches.length > 0) {
              ids = parsed.matches;
            }
          }
        } catch (err) {
          console.warn("AI gateway failed, using local semantic matching:", err);
        }
      }

      // High-performance candidate pre-filtering using semantic scoring
      const localCandidates = localMatchCatalog(out, data.interests, data.location);

      // Query fast gpt-6.1-sol with pre-filtered candidates for intelligent enrichment
      if (ids.length === 0) {
        try {
          const topCandidates = localCandidates.slice(0, 15).map(c => out[c.id]).filter((c): c is NonNullable<typeof c> => c !== undefined);
          const catalog = topCandidates
            .map((c) => `${c.id}|${c.programme}|${c.level}|${c.u.name}|${c.u.city}`)
            .join("\n");
          const prompt = `Student interests: ${data.interests}\nPreferred location: ${data.location || "anywhere"}\n\nPre-filtered Options:\n${catalog}\n\nSelect up to 10 best matching programmes. Return strictly valid JSON format only: {"matches": [{"id": 0, "reason": "one sentence reason"}]}`;
          const aiText = await callAgentRouter({
            prompt,
            instructions: "You match international students to English-taught programmes in Italy. Choose ONLY from the candidate lines given. Return JSON with matches array containing id and reason. Never invent programmes.",
            model: process.env["AGENTROUTER_MODEL"] || "gpt-6.1-sol",
          });
          if (aiText) {
            const jsonMatch = aiText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              const parsed = JSON.parse(jsonMatch[0]);
              if (Array.isArray(parsed?.matches) && parsed.matches.length > 0) {
                ids = parsed.matches.filter((m: any) => typeof m.id === "number" && out[m.id]);
              }
            }
          }
        } catch {
          // Fallback cleanly to high-accuracy local semantic matches
        }
      }

      // Guaranteed deterministic fallback if AI is delayed
      if (ids.length === 0) {
        ids = localCandidates;
      }

      // Admin verification records (per university + level) override static flags
      type PV = { university_slug: string; level: string; verified: boolean; source_url: string | null; checked_on: string | null };
      let pv: PV[] = [];
      try {
        const url = process.env["SUPABASE_URL"], pk = process.env["SUPABASE_PUBLISHABLE_KEY"];
        if (url && pk) {
          const r = await fetch(`${url}/rest/v1/program_verifications?select=university_slug,level,verified,source_url,checked_on`, { headers: { apikey: pk } });
          if (r.ok) pv = await r.json();
        }
      } catch { /* fall back to static flags */ }
      const pvMap = new Map(pv.map((r) => [`${r.university_slug}:${r.level}`, r]));

      const seen = new Set<number>();
      const matches: Match[] = [];
      for (const m of ids) {
        const c = out[m.id];
        if (!c || seen.has(m.id)) continue;
        seen.add(m.id);
        const rec = pvMap.get(`${c.u.slug}:${c.level}`);
        matches.push({
          programme: c.programme,
          level: c.level,
          university: c.u.name,
          slug: c.u.slug,
          city: c.u.city,
          region: c.u.region,
          sourceUrl: rec?.source_url || c.u.source_url || c.u.website,
          verified: rec ? rec.verified : isVerified(c.u),
          verifiedNote: rec ? (rec.verified ? `Verified by admin on ${rec.checked_on}` : "Marked not yet verified by admin") : (c.u.verified ?? null),
          reason: m.reason,
        });
      }

      return {
        matches,
        note: locationMatched ? null : "No university matched that location, so all of Italy was searched.",
        error: null,
      };
    } catch (err) {
      console.error("matchProgrammes error:", err);
      return {
        matches: [],
        note: null,
        error: err instanceof Error ? err.message : "Failed to find matching programmes.",
      };
    }
  });
