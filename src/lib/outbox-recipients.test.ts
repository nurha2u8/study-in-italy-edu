// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseRecipientPhoneMap, recipientRegistryMatches } from "./outbox-recipients";
const A = "10000000-0000-4000-8000-000000000001";
const B = "10000000-0000-4000-8000-000000000002";
describe("private registry configuration", () => {
  it("rejects escaped duplicate UUID keys and more than twenty recipients", () => {
    const escaped = A.replace("1", "\\u0031");
    expect(
      parseRecipientPhoneMap(`{"${A}":"+447700900001","${escaped}":"+447700900002"}`),
    ).toBeNull();
    const oversized = Object.fromEntries(
      Array.from({ length: 21 }, (_, i) => [
        crypto.randomUUID(),
        `+447700900${String(i).padStart(3, "0")}`,
      ]),
    );
    expect(parseRecipientPhoneMap(JSON.stringify(oversized))).toBeNull();
  });
  it.each([
    "{}",
    "[]",
    "null",
    `{"${A}":"+447700900001","${A}":"+447700900002"}`,
    `{"${A}":"+447700900001",}`,
    JSON.stringify({ [A]: "+447700900001", [B]: "+88+447700900001" }),
    JSON.stringify({ [A]: { phone: "+447700900001" } }),
    JSON.stringify({ [A]: "bad" }),
  ])("rejects malformed or ambiguous mapping %s", (raw) => {
    expect(parseRecipientPhoneMap(raw)).toBeNull();
  });
  it("reconciles exactly the active UUIDs without modifying history", () => {
    const mapping = parseRecipientPhoneMap(
      JSON.stringify({ [A]: "+447700900001", [B]: "+447700900002" }),
    )!;
    const rows = [
      { recipient_id: A, active: true },
      { recipient_id: B, active: true },
    ];
    expect(recipientRegistryMatches(mapping, rows)).toBe(true);
    for (const bad of [
      null,
      [],
      rows.slice(1),
      [...rows, rows[0]],
      [{ recipient_id: A, active: false }, rows[1]],
      [{ ...rows[0], phone: "private" }, rows[1]],
    ])
      expect(recipientRegistryMatches(mapping, bad)).toBe(false);
    expect(rows).toEqual([
      { recipient_id: A, active: true },
      { recipient_id: B, active: true },
    ]);
  });
});
