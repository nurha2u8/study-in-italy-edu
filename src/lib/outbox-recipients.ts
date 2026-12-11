import { normalizeSeatAlertPhone } from "./seat-alerts-api";

export const RECIPIENT_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** Strict flat secret JSON: JSON.parse alone silently accepts duplicate keys. */
export function parseRecipientPhoneMap(raw: string): Record<string, string> | null {
  if (raw.length > 8192) return null;
  const source = raw.trim();
  if (!source.startsWith("{") || !source.endsWith("}")) return null;
  const content = source.slice(1, -1);
  const pair = /\s*("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")\s*(,|$)/gy;
  const result: Record<string, string> = {};
  const phones = new Set<string>();
  let offset = 0;
  try {
    while (offset < content.length) {
      pair.lastIndex = offset;
      const match = pair.exec(content);
      if (!match) return null;
      const id: unknown = JSON.parse(match[1]!);
      const phone: unknown = JSON.parse(match[2]!);
      if (
        typeof id !== "string" ||
        !RECIPIENT_UUID.test(id) ||
        typeof phone !== "string" ||
        id in result
      )
        return null;
      const normalized = normalizeSeatAlertPhone(phone);
      if (!normalized.ok || phones.has(normalized.phone)) return null;
      result[id] = normalized.phone;
      phones.add(normalized.phone);
      offset = pair.lastIndex;
      if (match[3] === "," && offset === content.length) return null;
    }
  } catch {
    return null;
  }
  return Object.keys(result).length > 0 && Object.keys(result).length <= 20 ? result : null;
}

/** Exact active-set comparison. Never changes a historical event snapshot. */
export function recipientRegistryMatches(mapping: Record<string, string>, rows: unknown): boolean {
  if (!Array.isArray(rows) || !rows.length || rows.length > 20) return false;
  const ids = new Set<string>();
  for (const row of rows) {
    if (!row || typeof row !== "object" || Array.isArray(row)) return false;
    const r = row as Record<string, unknown>;
    if (
      Object.keys(r).length !== 2 ||
      typeof r["recipient_id"] !== "string" ||
      !RECIPIENT_UUID.test(r["recipient_id"]) ||
      r["active"] !== true ||
      ids.has(r["recipient_id"])
    )
      return false;
    ids.add(r["recipient_id"]);
  }
  return (
    ids.size === Object.keys(mapping).length && Object.keys(mapping).every((id) => ids.has(id))
  );
}
