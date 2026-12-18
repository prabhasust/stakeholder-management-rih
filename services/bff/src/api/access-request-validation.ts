// Request validation for every F-006 route (T049; FR-003, NFR-SEC-A12, BE-09; contracts/access-bff.openapi.yaml).
// Who the caller is and what they may do come from the verified token only, so a request never gets to send a role,
// scope, clearance or user id. The query string is refused for every route by F-004's input limits (server.ts); a
// route that takes no body refuses any body here. A route that takes a body reads it with a length limit and accepts
// only the properties its contract schema declares (additionalProperties: false).
import type { IncomingMessage } from "node:http";

/** Whether the request carries a body at all: a length above 0, or a chunked body of unknown length. */
export function hasBody(request: IncomingMessage): boolean {
  const length = Number(request.headers["content-length"] ?? "0");
  return length > 0 || Number.isNaN(length) || request.headers["transfer-encoding"] !== undefined;
}

/** The longest body a settings route accepts: the srih_setting value limit (contract changeAccessSetting). */
export const MAX_SETTINGS_BODY_CHARACTERS = 4000;

/** F-022 CR-F022-01 F: the longest body of the five routes that carry a state of play or a wording. */
export const MAX_RECORD_BODY_CHARACTERS = 24_000;
const LARGE_BODY_OPERATIONS: readonly string[] = ["createIssue", "updateIssue", "createPosition", "createPositionVersion", "updatePositionVersion"];

/** The body limit of a route by its operation id: 24,000 characters for the five above, 4,000 for every other. */
export function bodyLimitOf(operation: string): number {
  return LARGE_BODY_OPERATIONS.includes(operation) ? MAX_RECORD_BODY_CHARACTERS : MAX_SETTINGS_BODY_CHARACTERS;
}

/**
 * Reads a JSON body of at most `maxCharacters`. Returns `{ ok: false }` for a body that is too long or is not JSON;
 * reading stops as soon as the limit is passed, so a large body is never held in memory.
 */
export async function readJsonBody(
  request: IncomingMessage, maxCharacters: number,
): Promise<{ ok: true; value: unknown } | { ok: false; reason: "too_large" | "not_json" }> {
  let text = "";
  request.setEncoding("utf8");
  for await (const chunk of request) {
    text += String(chunk);
    if (text.length > maxCharacters) return { ok: false, reason: "too_large" };
  }
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, reason: "not_json" };
  }
}

/** Whether a body is an object holding exactly the named properties: any other property could carry a role or user. */
export function hasOnlyProperties(body: unknown, required: readonly string[], optional: readonly string[] = []): body is Record<string, unknown> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return false;
  const keys = Object.keys(body);
  return required.every((name) => keys.includes(name)) && keys.every((name) => required.includes(name) || optional.includes(name));
}
