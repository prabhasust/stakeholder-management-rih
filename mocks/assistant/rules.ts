// The assistant mock's rules (data-model §10.2, AST-01 to AST-08 and AST-11). Each rule is one small function, so a
// reader can match it to its row of the table. The fault modes (AST-09) are in faults.ts; the pack-version check
// (AST-10) is the shared seed loader's, run when a run is made (server.ts).
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import type { AssistantQuestion, AssistantAnswerPart, AssistantSource } from "../../data/synthetic/assistant-question-set";
import { userMaySee } from "../../data/synthetic/seed-access";
import { seededUsers, type SeededUser } from "../../data/synthetic/seeded-users";
import { BRIEFING_REQUEST_EVENT, CAPTURE_REQUEST_EVENT, captureFieldPaths } from "../../connectors/assistant/mapping";
import { MockTokenRefused, verifyMockToken, type MockTrust } from "../shared/mock-token-verifier";
import { AGENT_INVOKE_PERMISSION, ASSISTANT_AUDIENCE } from "./tokens";

/** The longest question the contract accepts (activity.text maxLength). */
const QUESTION_MAX_CHARACTERS = 2000;
// F-005's records slice: the one place that says which entity set holds each canonical table.
const RECORD_STORE_CONTRACT = "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml";

// ----- AST-01 and AST-11: who is calling -----

export type CallerCheck = { kind: "accepted"; userId: string } | { kind: "refused"; status: 401 | 403; code: string };

/**
 * AST-01: only a mock JWT signed by the run's identity trust, for the assistant's audience, is accepted; anything
 * else is 401. AST-11: a valid one whose `scp` lacks the agent-invoke permission is 403, as the real service refuses a
 * user who may not invoke the agent.
 */
export function checkCaller(authorization: string | undefined, trust: MockTrust): CallerCheck {
  const token = authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : undefined;
  if (!token) return { kind: "refused", status: 401, code: "Unauthorized" };
  let claims: Record<string, unknown>;
  try {
    claims = verifyMockToken(token, trust);
  } catch (error) {
    if (error instanceof MockTokenRefused) return { kind: "refused", status: 401, code: "Unauthorized" };
    throw error;
  }
  if (claims.aud !== ASSISTANT_AUDIENCE || typeof claims.oid !== "string") return { kind: "refused", status: 401, code: "Unauthorized" };
  const scopes = typeof claims.scp === "string" ? claims.scp.split(" ") : [];
  if (!scopes.includes(AGENT_INVOKE_PERMISSION)) return { kind: "refused", status: 403, code: "Forbidden" };
  return { kind: "accepted", userId: claims.oid };
}

// ----- The request bodies the contract allows -----

/** startConversation's body: an object with, at most, `emitStartConversationEvent: false`. */
export function isStartBody(body: unknown): boolean {
  if (!isObject(body)) return false;
  return Object.entries(body).every(([name, value]) => name === "emitStartConversationEvent" && value === false);
}

/** askInConversation's body: `{activity: {type: "message", text, textFormat?: "plain"}}` and nothing else. Returns the text. */
export function questionTextOf(body: unknown): string | undefined {
  if (!isObject(body) || Object.keys(body).some((name) => name !== "activity") || !isObject(body.activity)) return undefined;
  const { activity } = body;
  if (Object.keys(activity).some((name) => !["type", "text", "textFormat"].includes(name))) return undefined;
  if (activity.type !== "message" || (activity.textFormat !== undefined && activity.textFormat !== "plain")) return undefined;
  const text = activity.text;
  return typeof text === "string" && text.length >= 1 && text.length <= QUESTION_MAX_CHARACTERS ? text : undefined;
}

/**
 * AST-13: a capture proposal request is `{activity: {type: "event", name: "srih.captureProposalRequest", value}}` and
 * nothing else. Returns the value, still unchecked (the contract judges it); undefined for any other body.
 */
export function captureRequestOf(body: unknown): { value: unknown } | undefined {
  if (!isObject(body) || Object.keys(body).some((name) => name !== "activity") || !isObject(body.activity)) return undefined;
  const { activity } = body;
  if (Object.keys(activity).some((name) => !["type", "name", "value"].includes(name)) || !("value" in activity)) return undefined;
  return activity.type === "event" && activity.name === CAPTURE_REQUEST_EVENT ? { value: activity.value } : undefined;
}

/**
 * AST-14: a briefing lines request is `{activity: {type: "event", name: "srih.briefingLinesRequest", value}}` and nothing
 * else. Returns the value, still unchecked (the contract judges it); undefined for any other body.
 */
export function briefingRequestOf(body: unknown): { value: unknown } | undefined {
  if (!isObject(body) || Object.keys(body).some((name) => name !== "activity") || !isObject(body.activity)) return undefined;
  const { activity } = body;
  if (Object.keys(activity).some((name) => !["type", "name", "value"].includes(name)) || !("value" in activity)) return undefined;
  return activity.type === "event" && activity.name === BRIEFING_REQUEST_EVENT ? { value: activity.value } : undefined;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// ----- AST-02 to AST-06: what the answer holds -----

/** AST-02: the question is matched exactly, after trimming, to one seed question; no match is an unknown question. */
export function findQuestion(questions: readonly AssistantQuestion[], text: string): AssistantQuestion | undefined {
  const asked = text.trim();
  return questions.find((question) => question.question === asked);
}

/**
 * AST-12: a seed question of kind `off-topic` or `opinion` is declined, for any user with a valid token. The mock
 * decides this from the seed's kind alone; the real agent's judgement of what is off-topic is not simulated (SIM-CON-05).
 */
export function isDeclinedKind(question: AssistantQuestion): boolean {
  return question.questionKind === "off-topic" || question.questionKind === "opinion";
}

/**
 * AST-03 and AST-04: the parts whose every source the caller may see, by the pack's own access rule (`userMaySee`).
 * A caller who is not a seeded hub user (a mock persona, say) may see nothing. No parts left gives the same reply as
 * an unknown question, with no added delay. AST-06: everything returned comes from the seed, which holds no hidden field.
 */
export function partsFor(question: AssistantQuestion, userId: string): AssistantAnswerPart[] {
  const user = seededUserOf(userId);
  if (!user) return [];
  return question.answerParts.filter((part) => part.sources.every((source) => maySee(user, source)));
}

function maySee(user: SeededUser, source: AssistantSource): boolean {
  // F-022 CR-F022-04 (the draft-audience rule): a Draft, an In review version and a never-approved position are for their audience alone, and a
  // Discarded version has none. Whoever else may open the table is told nothing of them, as if the question were not known.
  if (source.audience !== undefined && !source.audience.includes(user.hubUserId.toLowerCase())) return false;
  // A record's table decides whether a business role is needed (F-006 D5); a document has no table.
  const entitySet = source.table === undefined ? undefined : entitySetOf(source.table);
  return userMaySee(user, source.scope, source.sensitivity, entitySet);
}

let usersById: ReadonlyMap<string, SeededUser> | undefined;
function seededUserOf(userId: string): SeededUser | undefined {
  usersById ??= new Map(seededUsers().map((user) => [user.hubUserId, user]));
  return usersById.get(userId);
}

let entitySetsByTable: ReadonlyMap<string, string> | undefined;
/** `position-version` → `srih_positionversions`, read from F-005's contract (`x-schema-by-entity-set`). */
function entitySetOf(table: string): string | undefined {
  if (!entitySetsByTable) {
    const contract = parse(readFileSync(RECORD_STORE_CONTRACT, "utf8")) as { components: { schemas: { Record: { "x-schema-by-entity-set": Record<string, string> } } } };
    const bySet = contract.components.schemas.Record["x-schema-by-entity-set"];
    // PositionVersion → position-version, the canonical spelling.
    entitySetsByTable = new Map(Object.entries(bySet).map(([entitySet, schemaName]) => [schemaName.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase(), entitySet]));
  }
  return entitySetsByTable.get(table);
}

// ----- AST-07: the field log -----

export interface ReceivedFields {
  fieldNames: string[];
  dataClasses: string[];
}

/**
 * AST-07: the names of the fields a call carried, each with its class from the contract. The values are never kept:
 * the question text is `restricted` and is never logged.
 */
export function receivedFields(names: readonly string[], classes: Readonly<Record<string, string>>): ReceivedFields {
  return { fieldNames: [...names], dataClasses: names.map((name) => classes[name] ?? "unclassified") };
}

/**
 * The field names an activity carries, as the log names them: `activity.type`, and for a capture request each field
 * inside `value` by its path (`activity.value.from.address`), so the log can class them one by one.
 */
export function activityFieldNames(activity: Record<string, unknown> | undefined): string[] {
  return Object.entries(activity ?? {}).flatMap(([name, value]) => (name === "value" && isObject(value) ? captureFieldPaths(value, "activity.value") : [`activity.${name}`]));
}
