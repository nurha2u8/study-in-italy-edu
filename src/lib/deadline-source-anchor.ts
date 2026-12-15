import type { CallRow } from "./deadlines";

/**
 * Source anchors for admin deadline corrections, stored in the override's existing `id`:
 *
 *   source-fix:v1:<base64url(JSON [sourceSlug, callName, level, openDate | null])>
 *
 * The anchor names the source round a correction belongs to by fields that do not change when
 * the correction changes dates, fee or portal: the round's own source university slug (not the
 * directory slug), its call name and its level. The original opening date is added only when those
 * three fields identify more than one round (e.g. Parma's and Siena's two "1st Call" rounds).
 *
 * Any id with the reserved prefix that does not decode exactly fails closed: it is never applied
 * and never turned into a new deadline.
 */
export const SOURCE_ANCHOR_PREFIX = "source-fix:";
const V1 = `${SOURCE_ANCHOR_PREFIX}v1:`;
const MAX_FIELD = 200;

export interface SourceAnchor {
  sourceSlug: string;
  callName: string;
  level: string;
  /** Only present when needed to tell otherwise identical rounds apart. */
  openDate: string | null;
}

export type AnchorDecode = { ok: true; anchor: SourceAnchor } | { ok: false; reason: string };

export const isSourceAnchorId = (id: string | null | undefined) => typeof id === "string" && id.startsWith(SOURCE_ANCHOR_PREFIX);

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): string | null {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) return null;
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (value.length % 4)) % 4);
    const binary = atob(padded);
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(binary, (ch) => ch.charCodeAt(0)));
  } catch {
    return null;
  }
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const validText = (value: unknown): value is string => typeof value === "string" && value.trim() === value && value.length > 0 && value.length <= MAX_FIELD;

export function encodeSourceAnchor(anchor: SourceAnchor): string {
  if (!validText(anchor.sourceSlug) || !validText(anchor.callName) || !validText(anchor.level)) throw new Error("Invalid source anchor fields");
  if (anchor.openDate !== null && !ISO_DAY.test(anchor.openDate)) throw new Error("Invalid source anchor opening date");
  return V1 + toBase64Url(JSON.stringify([anchor.sourceSlug, anchor.callName, anchor.level, anchor.openDate]));
}

export function decodeSourceAnchor(id: string): AnchorDecode {
  if (!isSourceAnchorId(id)) return { ok: false, reason: "not a source anchor" };
  if (!id.startsWith(V1)) return { ok: false, reason: "unsupported anchor version" };
  const json = fromBase64Url(id.slice(V1.length));
  if (json === null) return { ok: false, reason: "anchor is not valid base64url" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, reason: "anchor is not valid JSON" };
  }
  if (!Array.isArray(parsed) || parsed.length !== 4) return { ok: false, reason: "anchor has the wrong shape" };
  const [sourceSlug, callName, level, openDate] = parsed as unknown[];
  if (!validText(sourceSlug) || !validText(callName) || !validText(level)) return { ok: false, reason: "anchor fields are missing or invalid" };
  if (!(openDate === null || (typeof openDate === "string" && ISO_DAY.test(openDate)))) return { ok: false, reason: "anchor opening date is invalid" };
  const anchor: SourceAnchor = { sourceSlug, callName, level, openDate: openDate as string | null };
  // Only the canonical encoding is accepted, so one round has exactly one anchor id.
  if (encodeSourceAnchor(anchor) !== id) return { ok: false, reason: "anchor is not canonically encoded" };
  return { ok: true, anchor };
}

const sameText = (a: string | null | undefined, b: string | null | undefined) => (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

/** Rounds that carry the anchor's identity (exact source slug, call name and level, plus opening date if anchored). */
export function anchorCandidates<T extends Pick<CallRow, "university_slug" | "call_name" | "level" | "open_date">>(rows: readonly T[], anchor: SourceAnchor): T[] {
  return rows.filter(
    (row) =>
      row.university_slug === anchor.sourceSlug &&
      sameText(row.call_name, anchor.callName) &&
      row.level === anchor.level &&
      (anchor.openDate === null || row.open_date === anchor.openDate)
  );
}

/** The anchor for one source round, with the opening date only when it is needed to single the round out. */
export function anchorForRound(rows: readonly CallRow[], round: CallRow): SourceAnchor {
  const base: SourceAnchor = { sourceSlug: round.university_slug, callName: round.call_name, level: round.level, openDate: null };
  return anchorCandidates(rows, base).length > 1 ? { ...base, openDate: round.open_date ?? null } : base;
}
