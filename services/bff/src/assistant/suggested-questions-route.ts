// F-028 T013: the Ask pane's suggested questions (FR-002, BI-002, NFR-INT-06; ADR-F028-03;
// contracts/ask-pane-bff.openapi.yaml `readSuggestedQuestions`).
//
//   GET /api/v1/assistant/suggested-questions     any signed-in user holding a hub role
//
// The questions are product wording held in the setting `assistant.suggestedQuestions` (1 to 5 questions, each 1 to
// 2,000 characters, as JSON text). The setting is read as the signed-in user through the records gateway, every time,
// and never kept, so a change applies to the next request. The server has already refused a caller with no hub role
// (403), a request over the per-client limit (429) and one with a query string or body (400).
//
// A setting that is missing, held twice, not JSON, or out of limits is not an error for the person: they get an empty
// list and still ask. The reason goes in the payload-free diagnostic `suggested_questions_unreadable` (the key and the
// reason, never a question). A store that cannot be read at all is 503, with nothing partial.
import type { RouteOutcome } from "../api/access-settings-routes";
import type { BackendAccessServices } from "../api/me-access-route";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { UserRecordStore } from "../records/records-gateway";

export const SUGGESTED_QUESTIONS_KEY = "assistant.suggestedQuestions";
/** The limits of the setting's value (data-model §3); the 2,000 is the ask route's question limit. */
const MOST_QUESTIONS = 5;
const MOST_CHARACTERS = 2000;
/** The settings table has a handful of rows; one page holds them all. */
const SETTINGS_PAGE_SIZE = 100;

/** Why a setting could not be used. A fixed list, so the diagnostic never carries free text. */
export type UnreadableReason = "missing" | "duplicated" | "not_json" | "not_a_list_of_text" | "wrong_count" | "too_long";

export type SuggestedQuestionsRead =
  | { kind: "read"; questions: string[] }
  | { kind: "unreadable"; reason: UnreadableReason }
  | { kind: "unavailable" };

export interface SuggestedQuestionsServices {
  access: BackendAccessServices;
  /** Where the diagnostic line goes; standard output when not given (as the AI switch's does). */
  writeDiagnostic?: (line: string) => void;
}

export interface SuggestedQuestionsCall {
  claims: VerifiedClaims;
  requestId: string;
}

/** The value text of the setting, checked against its limits. Pure, so each reason can be tested alone. */
export function questionsFromValue(valueText: unknown): { questions: string[] } | { reason: UnreadableReason } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(typeof valueText === "string" ? valueText : "");
  } catch {
    return { reason: "not_json" };
  }
  if (!Array.isArray(parsed) || parsed.some((item) => typeof item !== "string" || item.trim() === "")) return { reason: "not_a_list_of_text" };
  if (parsed.length < 1 || parsed.length > MOST_QUESTIONS) return { reason: "wrong_count" };
  if (parsed.some((item: string) => item.length > MOST_CHARACTERS)) return { reason: "too_long" };
  return { questions: parsed as string[] };
}

/** Reads the setting as the user. Two rows for the key are not resolved by picking one. */
export async function readSuggestedQuestions(store: Pick<UserRecordStore, "listRecords">): Promise<SuggestedQuestionsRead> {
  const listed = await store.listRecords("setting", { where: { key: SUGGESTED_QUESTIONS_KEY }, fields: ["key", "value"], pageSize: SETTINGS_PAGE_SIZE });
  if (listed.status === "failure") return { kind: "unavailable" };
  const rows = listed.value.records.filter((record) => record.key === SUGGESTED_QUESTIONS_KEY);
  if (rows.length === 0) return { kind: "unreadable", reason: "missing" };
  if (rows.length > 1) return { kind: "unreadable", reason: "duplicated" };
  const checked = questionsFromValue(rows[0].value);
  return "questions" in checked ? { kind: "read", questions: checked.questions } : { kind: "unreadable", reason: checked.reason };
}

// The same shape as a request id the hub accepts; anything else is written as `invalid`, so no free text gets in.
const PLAIN_IDENTIFIER = /^[A-Za-z0-9_.:-]{1,64}$/;

/** The diagnostic line: the category, the key, the reason and the request id. Never the value, never a question. */
export function suggestedQuestionsUnreadableLine(reason: UnreadableReason, requestId: string): string {
  return JSON.stringify({
    diagnostic: "suggested_questions_unreadable", key: SUGGESTED_QUESTIONS_KEY, reason, requestId: PLAIN_IDENTIFIER.test(requestId) ? requestId : "invalid",
  });
}

/** GET /api/v1/assistant/suggested-questions. */
export async function readSuggestedQuestionsRoute(services: SuggestedQuestionsServices, call: SuggestedQuestionsCall): Promise<RouteOutcome> {
  // A user the hub holds no store token for can read nothing: unavailable, never an empty list (fail closed).
  const token = services.access.storeTokenFor(call.claims);
  if (token === undefined) return { kind: "problem", problem: "unavailable" };
  const read = await readSuggestedQuestions(services.access.gateway.forUser({ reference: call.claims.oid, token }, call.requestId));
  if (read.kind === "unavailable") return { kind: "problem", problem: "unavailable" };
  if (read.kind === "unreadable") {
    (services.writeDiagnostic ?? ((line) => { process.stdout.write(`${line}\n`); }))(suggestedQuestionsUnreadableLine(read.reason, call.requestId));
    return { kind: "reply", body: { questions: [] } };
  }
  return { kind: "reply", body: { questions: read.questions } };
}
