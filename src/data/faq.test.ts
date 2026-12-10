import { describe, it, expect } from "vitest";
import { HOME_FAQ, buildFaqPageJsonLd } from "./faq";

describe("homepage FAQ structured data", () => {
  it("emits a valid FAQPage with one Question per FAQ item", () => {
    const schema = buildFaqPageJsonLd();
    expect(schema["@context"]).toBe("https://schema.org");
    expect(schema["@type"]).toBe("FAQPage");
    const entities = schema["mainEntity"] as Array<{ "@type": string; name: string; acceptedAnswer: { "@type": string; text: string } }>;
    expect(entities).toHaveLength(HOME_FAQ.length);
    for (const entity of entities) {
      expect(entity["@type"]).toBe("Question");
      expect(entity.name.trim().endsWith("?")).toBe(true);
      expect(entity.acceptedAnswer["@type"]).toBe("Answer");
      expect(entity.acceptedAnswer.text.length).toBeGreaterThan(40);
    }
  });

  it("serialises to JSON that survives a round trip", () => {
    const json = JSON.stringify(buildFaqPageJsonLd());
    expect(JSON.parse(json)["@type"]).toBe("FAQPage");
  });

  it("has no duplicate questions", () => {
    const questions = HOME_FAQ.map((item) => item.question);
    expect(new Set(questions).size).toBe(questions.length);
  });
});
