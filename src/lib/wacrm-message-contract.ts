/** Source contract: owner-supplied WACRM src/app/api/v1/messages/route.ts.
 * No request-level idempotency exists. An uncertain response is a HOLD, never evidence of failure.
 * References are returned to the caller only, never persisted in notification history.
 */
export type WacrmMessageResult =
  | { ok: true; messageId: string; internalMessageId: string }
  | {
      ok: false;
      permanent: boolean;
      errorCode: string;
      ambiguous?: boolean;
      retryAfterMs?: number;
    };

export function parseRetryAfter(value: string | null, now = Date.now()): number | null {
  if (!value) return null;
  if (/^\d+$/.test(value.trim())) {
    const seconds = Number(value.trim());
    return Number.isSafeInteger(seconds) && seconds <= Number.MAX_SAFE_INTEGER / 1000
      ? seconds * 1000
      : null;
  }
  // HTTP-date permits IMF-fixdate and the two obsolete wire formats.
  const text = value.trim();
  const imf =
    /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), (\d{2}) ([A-Z][a-z]{2}) (\d{4}) (\d{2}):(\d{2}):(\d{2}) GMT$/.exec(
      text,
    );
  const obsolete =
    /^(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday), (\d{2})-([A-Z][a-z]{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2}) GMT$/.exec(
      text,
    );
  const asc =
    /^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) ([A-Z][a-z]{2}) ( ?\d{1,2}) (\d{2}):(\d{2}):(\d{2}) (\d{4})$/.exec(
      text,
    );
  const match = imf ?? obsolete;
  if (!match && !asc) return null;
  const monthName = match ? match[3]! : asc![2]!;
  const month = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ].indexOf(monthName);
  const day = Number(match ? match[2] : asc![3]);
  let year = Number(match ? match[4] : asc![7]);
  const hour = Number(match ? match[5] : asc![4]);
  const minute = Number(match ? match[6] : asc![5]);
  const second = Number(match ? match[7] : asc![6]);
  if (obsolete) {
    const current = new Date(now);
    year += Math.floor(current.getUTCFullYear() / 100) * 100;
    const future = new Date(now);
    future.setUTCFullYear(future.getUTCFullYear() + 50);
    if (Date.UTC(year, month, day, hour, minute, second) > future.getTime()) year -= 100;
  }
  if (year < 1601 || month < 0 || day < 1 || hour > 23 || minute > 59 || second > 59) return null;
  const date = Date.UTC(year, month, day, hour, minute, second);
  const parsed = new Date(date);
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month ||
    parsed.getUTCDate() !== day
  )
    return null;
  const weekday = (match ? match[1]! : asc![1]!).slice(0, 3);
  if (["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][parsed.getUTCDay()] !== weekday)
    return null;
  return Math.max(0, date - now);
}

export function uncertainWacrmResult(errorCode: string): WacrmMessageResult {
  // Existing SQL supports no uncertain state. Its terminal failure state safely prevents
  // automatic/ordinary manual requeue; this is an operational hold, not proof of rejection.
  return { ok: false, permanent: true, ambiguous: true, errorCode };
}

export function parseWacrmMessageResponse(
  status: number,
  text: string,
  retryAfter: string | null,
): WacrmMessageResult {
  let body: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      body = parsed as Record<string, unknown>;
  } catch {
    // Never log raw bodies (provider errors may contain phone numbers).
  }
  if (status === 401 || status === 403)
    return { ok: false, permanent: true, errorCode: `wacrm_auth_${status}` };
  if (status === 400 || status === 404 || status === 422)
    return { ok: false, permanent: true, errorCode: `wacrm_permanent_${status}` };
  if (status === 429) {
    const retryAfterMs = parseRetryAfter(retryAfter);
    // SQL schedules no earlier than 60s after settlement. Longer/invalid delays HOLD
    // until reviewed scheduling support exists; never truncate the provider's delay.
    return {
      ok: false,
      permanent: retryAfterMs === null || retryAfterMs > 60000,
      errorCode:
        retryAfterMs !== null && retryAfterMs <= 60000
          ? "wacrm_transient_429"
          : "wacrm_permanent_429",
      ...(retryAfterMs !== null ? { retryAfterMs } : {}),
    };
  }
  const error = body?.["error"];
  if (
    status === 502 &&
    error &&
    typeof error === "object" &&
    (error as Record<string, unknown>)["code"] === "meta_error"
  ) {
    // WACRM wraps all send-core exceptions, including transport uncertainty, as meta_error.
    // Report the provider rejection envelope, but do not authorize a blind resend.
    return uncertainWacrmResult("wacrm_provider_rejected");
  }
  if (status !== 201 || !body || body["error"] || body["success"] === false || body["ok"] === false)
    return uncertainWacrmResult("wacrm_invalid_response");
  const data = body["data"];
  if (!data || typeof data !== "object" || Array.isArray(data))
    return uncertainWacrmResult("wacrm_invalid_response");
  const fields = data as Record<string, unknown>;
  const external = fields["whatsapp_message_id"];
  const internal = fields["message_id"];
  if (typeof external !== "string" || !/^[\x21-\x7e]{1,512}$/.test(external))
    return uncertainWacrmResult("wacrm_missing_message_id");
  if (
    typeof internal !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(internal)
  )
    return uncertainWacrmResult("wacrm_invalid_response");
  return { ok: true, messageId: external, internalMessageId: internal };
}

/** Dedicated notification capability. No fallback to the broad messages route. */
export function parseStaffNotificationResponse(
  status: number,
  text: string,
  retryAfter: string | null,
): WacrmMessageResult {
  let b: unknown;
  try {
    b = JSON.parse(text);
  } catch {
    return uncertainWacrmResult("wacrm_invalid_response");
  }
  const r = b as {
    data?: { outcome?: unknown; reservation_id?: unknown; whatsapp_message_id?: unknown };
    error?: { code?: unknown };
  };
  if (
    (status === 200 || status === 201) &&
    r !== null &&
    typeof r === "object" &&
    !Array.isArray(r) &&
    Object.keys(r).join(",") === "data" &&
    r.data !== null &&
    typeof r.data === "object" &&
    !Array.isArray(r.data) &&
    Object.keys(r.data).sort().join(",") === "outcome,reservation_id,whatsapp_message_id" &&
    r?.data?.outcome === "accepted" &&
    typeof r.data.reservation_id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(
      r.data.reservation_id,
    ) &&
    typeof r.data.whatsapp_message_id === "string" &&
    /^[!-~]{1,512}$/.test(r.data.whatsapp_message_id)
  )
    return {
      ok: true,
      internalMessageId: r.data.reservation_id,
      messageId: r.data.whatsapp_message_id,
    };
  if (status === 503 && r?.error?.code === "before_submission_unavailable")
    return { ok: false, permanent: false, errorCode: "wacrm_transient_503" };
  if (status === 429 && (r?.error?.code === "retry_later" || r?.error?.code === "rate_limited"))
    return parseWacrmMessageResponse(429, "{}", retryAfter);
  if ([400, 401, 403, 422].includes(status))
    return { ok: false, permanent: true, errorCode: "wacrm_permanent_" + status };
  return uncertainWacrmResult("wacrm_invalid_response");
}
