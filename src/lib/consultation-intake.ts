/**
 * Server-side intake for website consultation requests.
 *
 * A request counts as received only when it is saved to the `consultation_requests` table.
 * Nothing else is contacted: no CRM, WhatsApp or other provider.
 *
 * Duplicate protection: an identical request (same name, phone and level) seen again within
 * DUPLICATE_WINDOW_MS is acknowledged without inserting a second row. The memory is per server
 * instance, so it complements (does not replace) the client resubmit guard and the IP rate limit.
 */

export interface ConsultationRecord {
  name: string;
  phone: string;
  email?: string | undefined;
  city?: string | undefined;
  level: string;
  intake?: string | undefined;
  last_degree?: string | undefined;
  cgpa?: string | undefined;
  english_test?: string | undefined;
  message?: string | undefined;
}

export type StoreOutcome = "saved" | "failed" | "unconfigured";

export interface ConsultationIntakeDeps {
  /** Inserts the row. Resolves "unconfigured" when no database is configured. */
  store: (row: ConsultationRecord) => Promise<StoreOutcome>;
  now?: () => number;
}

export interface ConsultationIntakeResult {
  success: boolean;
  error?: string;
  /** True when this exact request was already received moments ago and no new row was created. */
  duplicate?: boolean;
}

export const CONSULTATION_NOT_RECORDED_ERROR =
  "We could not record your request right now. Please message us on WhatsApp so an adviser still sees it.";

export const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_REMEMBERED = 500;
const recent = new Map<string, number>();

/** A stable key for "the same request": case/space-insensitive name, digits-only phone, level. */
export function consultationFingerprint(row: Pick<ConsultationRecord, "name" | "phone" | "level">): string {
  const name = row.name.trim().toLowerCase().replace(/\s+/g, " ");
  const phone = row.phone.replace(/\D/g, "");
  return `${name}|${phone}|${row.level}`;
}

function rememberedRecently(key: string, now: number): boolean {
  for (const [k, at] of recent) {
    if (now - at > DUPLICATE_WINDOW_MS) recent.delete(k);
  }
  const at = recent.get(key);
  return at !== undefined && now - at <= DUPLICATE_WINDOW_MS;
}

function remember(key: string, now: number) {
  recent.set(key, now);
  while (recent.size > MAX_REMEMBERED) {
    const oldest = recent.keys().next().value;
    if (oldest === undefined) break;
    recent.delete(oldest);
  }
}

/** Test helper: forget remembered requests. */
export function resetConsultationMemory() {
  recent.clear();
}

export async function processConsultationRequest(
  data: ConsultationRecord,
  deps: ConsultationIntakeDeps,
): Promise<ConsultationIntakeResult> {
  const now = (deps.now ?? Date.now)();
  const key = consultationFingerprint(data);
  if (rememberedRecently(key, now)) return { success: true, duplicate: true };

  let outcome: StoreOutcome;
  try {
    outcome = await deps.store(data);
  } catch {
    outcome = "failed";
  }

  if (outcome !== "saved") return { success: false, error: CONSULTATION_NOT_RECORDED_ERROR };
  remember(key, now);
  return { success: true };
}
