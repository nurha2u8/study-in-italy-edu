/**
 * Server-side intake for website consultation requests.
 *
 * A request is recorded in two independent places:
 *  1. the `consultation_requests` table (Supabase), and
 *  2. the staff CRM (wp.alii.uk) as a tagged contact, through the contacts endpoint only —
 *     the same path /api/eligibility/lead uses. It never calls a messaging endpoint,
 *     so a consultation request cannot send a WhatsApp message to anyone.
 *
 * The student is told the request was sent only when at least one of the two succeeded.
 */
import { normalizeSeatAlertPhone } from "./seat-alerts-phone";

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
export type CrmOutcome = "synced" | "failed" | "unconfigured" | "skipped";

export interface ConsultationIntakeDeps {
  /** Inserts the row. Resolves "unconfigured" when no database client exists. */
  store: (row: ConsultationRecord) => Promise<StoreOutcome>;
  /** Creates or updates the CRM contact. Resolves "unconfigured" when no CRM key is set. */
  syncCrm: (contact: { phone: string; name: string; tags: string[] }) => Promise<CrmOutcome>;
}

export interface ConsultationIntakeResult {
  success: boolean;
  error?: string;
  saved: boolean;
  crmSynced: boolean;
}

export const CONSULTATION_NOT_RECORDED_ERROR =
  "We could not record your request right now. Please message us on WhatsApp so an adviser still sees it.";

const LEVEL_TAG: Record<string, string> = {
  "Bachelor's": "consultation-bachelor",
  "Master's": "consultation-master",
  PhD: "consultation-phd",
  "Not sure yet": "consultation-undecided",
};

export function consultationTags(level: string): string[] {
  return ["web-consultation", LEVEL_TAG[level] ?? "consultation-undecided"];
}

export async function processConsultationRequest(
  data: ConsultationRecord,
  deps: ConsultationIntakeDeps,
): Promise<ConsultationIntakeResult> {
  let store: StoreOutcome = "failed";
  try {
    store = await deps.store(data);
  } catch {
    store = "failed";
  }

  let crm: CrmOutcome = "skipped";
  const phone = normalizeSeatAlertPhone(data.phone);
  if (phone.ok) {
    try {
      crm = await deps.syncCrm({ phone: phone.phone, name: data.name, tags: consultationTags(data.level) });
    } catch {
      crm = "failed";
    }
  }

  const saved = store === "saved";
  const crmSynced = crm === "synced";
  if (!saved && !crmSynced) {
    return { success: false, error: CONSULTATION_NOT_RECORDED_ERROR, saved, crmSynced };
  }
  return { success: true, saved, crmSynced };
}
