/** Proposed WACRM-only capability core. NOT wired to a route or deployed.
 * The durable store implementation and its reviewed migration are prerequisites.
 * An in-flight reservation NEVER expires into automatic eligibility for another send.
 */
export const STAFF_NOTIFICATION_SCOPE = "notifications:staff-document";
type References = { message_id: string; whatsapp_message_id: string };
type Reservation =
  | { state: "reserved" }
  | { state: "accepted"; references: References }
  | { state: "in_flight" | "ambiguous" | "conflict" };

export interface NotificationCapabilityDependencies {
  authorize: (request: Request, scope: string) => Promise<{ accountId: string }>;
  // Account-scoped projection of the APPROVED registry/private secret mapping, not a second list.
  resolveRecipient: (
    accountId: string,
    recipientId: string,
  ) => Promise<{ phone: string; active: boolean } | null>;
  // Exact fixed server-selected name/language; independently synced approval, no caller parameters.
  resolveTemplate: (
    accountId: string,
  ) => Promise<{ name: string; language: string; status: string; version: string } | null>;
  lookup: (
    accountId: string,
    requestId: string,
    recipientId: string,
  ) => Promise<Exclude<Reservation, { state: "reserved" }> | null>;
  reserve: (
    accountId: string,
    requestId: string,
    recipientId: string,
    templateVersion: string,
  ) => Promise<Reservation>;
  recordAccepted: (
    accountId: string,
    requestId: string,
    references: References,
  ) => Promise<boolean>;
  recordAmbiguous: (accountId: string, requestId: string) => Promise<void>;
  // Direct approved template transport, without resolveConversationByPhone or CRM/webhook writes.
  sendOnce: (input: {
    to: string;
    type: "template";
    template: { name: string; language: string };
  }) => Promise<References>;
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const response = (code: string, status: number) => Response.json({ error: { code } }, { status });

export async function handleStaffNotification(
  request: Request,
  deps: NotificationCapabilityDependencies,
): Promise<Response> {
  let accountId: string;
  try {
    ({ accountId } = await deps.authorize(request, STAFF_NOTIFICATION_SCOPE));
  } catch {
    return response("unauthorized_or_forbidden", 403);
  }
  const raw = await request.text();
  if (raw.length > 1024) return response("bad_request", 400);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return response("bad_request", 400);
  }
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).length !== 2 ||
    typeof body["recipient_id"] !== "string" ||
    !uuid.test(body["recipient_id"]) ||
    typeof body["request_id"] !== "string" ||
    !uuid.test(body["request_id"])
  )
    return response("bad_request", 400);
  try {
    const recipientRow = await deps.resolveRecipient(accountId, body["recipient_id"]);
    const recipient = recipientRow
      ? { active: recipientRow.active, phone: recipientRow.phone }
      : null;
    if (
      !recipient?.active ||
      typeof recipient.phone !== "string" ||
      !/^\+[1-9][0-9]{7,14}$/.test(recipient.phone)
    )
      return response("recipient_ineligible", 403);
    // Read-only replay precedes current template checks; never reserve just to look up.
    const previous = await deps.lookup(accountId, body["request_id"], body["recipient_id"]);
    if (previous?.state === "accepted")
      return Response.json({ data: previous.references }, { status: 201 });
    if (previous) return response("outcome_requires_review", 409);
    const templateRow = await deps.resolveTemplate(accountId);
    // Detach primitive fields from a configuration object that could reload during reserve.
    const template = templateRow
      ? {
          name: templateRow.name,
          language: templateRow.language,
          status: templateRow.status,
          version: templateRow.version,
        }
      : null;
    if (
      !template ||
      template.status !== "APPROVED" ||
      !/^[a-z0-9_]{1,512}$/.test(template.name) ||
      !/^[a-z]{2,3}(?:_[A-Z]{2})?$/.test(template.language) ||
      !/^[0-9a-f]{64}$/.test(template.version)
    )
      return response("template_unavailable", 503);
    const reservation = await deps.reserve(
      accountId,
      body["request_id"],
      body["recipient_id"],
      template.version,
    );
    if (reservation.state === "accepted")
      return Response.json({ data: reservation.references }, { status: 201 });
    if (reservation.state !== "reserved") return response("outcome_requires_review", 409);
    try {
      const result = await deps.sendOnce({
        to: recipient.phone,
        type: "template",
        template: { name: template.name, language: template.language },
      });
      if (
        !result ||
        typeof result.message_id !== "string" ||
        !uuid.test(result.message_id) ||
        typeof result.whatsapp_message_id !== "string" ||
        !/^[\x21-\x7e]{1,512}$/.test(result.whatsapp_message_id)
      )
        throw new Error("Uncertain acceptance persistence");
      const references = {
        message_id: result.message_id,
        whatsapp_message_id: result.whatsapp_message_id,
      };
      if (!(await deps.recordAccepted(accountId, body["request_id"], references)))
        throw new Error("Uncertain acceptance persistence");
      return Response.json({ data: references }, { status: 201 });
    } catch {
      // If even this fails, durable in_flight still blocks every duplicate.
      await deps.recordAmbiguous(accountId, body["request_id"]);
      return response("outcome_requires_review", 409);
    }
  } catch {
    return response("unavailable", 503);
  }
}
