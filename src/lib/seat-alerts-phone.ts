/**
 * Shared WhatsApp / E.164 phone normalization for CEnT-S Seat Alerts.
 * Used identically on the frontend form and backend API handler.
 */

export type PhoneNormalizationResult =
  | {
      ok: true;
      /** Canonical E.164 number with leading '+' (e.g. "+8801635281552") */
      phone: string;
      /** Digits-only form without '+' (e.g. "8801635281552") for Meta / legacy rows */
      digits: string;
    }
  | {
      ok: false;
      error: string;
    };

export const PHONE_FORMAT_HELP_TEXT = "e.g. 017XXXXXXXX or +88017XXXXXXXX";

/**
 * Normalize an incoming phone number:
 * 1. Strip whitespace, dashes, dots, and parentheses.
 * 2. Convert Bangladeshi 11-digit local numbers (`/^01[3-9]\d{8}$/`) to `+880...`.
 * 3. Convert Bangladeshi `8801[3-9]\d{8}` numbers to `+8801[3-9]\d{8}`.
 * 4. Validate international E.164 numbers (`/^\+[1-9]\d{7,14}$/`).
 */
export function normalizeSeatAlertPhone(rawPhone: string): PhoneNormalizationResult {
  const trimmed = String(rawPhone ?? "").trim();
  if (!trimmed) {
    return { ok: false, error: "Please enter your WhatsApp number." };
  }

  // Strip spaces, dashes, dots, and parentheses while keeping '+'
  const compact = trimmed.replace(/[\s().-]+/g, "");

  // Reject characters other than an optional leading '+' followed by digits
  if (!/^\+?\d+$/.test(compact)) {
    return {
      ok: false,
      error: `Invalid phone number format. Use ${PHONE_FORMAT_HELP_TEXT}.`,
    };
  }

  let normalized = compact;

  // Bangladeshi local 11-digit mobile: 013..019 + 8 digits -> +8801...
  if (/^01[3-9]\d{8}$/.test(compact)) {
    normalized = `+880${compact.slice(1)}`;
  } else if (/^8801[3-9]\d{8}$/.test(compact)) {
    // Bangladeshi international without '+'
    normalized = `+${compact}`;
  } else if (/^\+88001[3-9]\d{8}$/.test(compact)) {
    // Handle accidental trunk zero after +880 (e.g. +880017...)
    normalized = `+880${compact.slice(5)}`;
  } else if (!compact.startsWith("+") && /^[1-9]\d{7,14}$/.test(compact)) {
    // Do not silently assume country code for bare non-BD national numbers; require explicit '+'
    return {
      ok: false,
      error: `Please include your country code (e.g. +88017XXXXXXXX or +39XXXXXXXXXX) or enter an 11-digit Bangladeshi number (${PHONE_FORMAT_HELP_TEXT}).`,
    };
  }

  if (!/^\+[1-9]\d{7,14}$/.test(normalized)) {
    return {
      ok: false,
      error: `Invalid WhatsApp number format. Enter a valid number (${PHONE_FORMAT_HELP_TEXT}).`,
    };
  }

  return {
    ok: true,
    phone: normalized,
    digits: normalized.slice(1),
  };
}
