// F-019 T022: POST /api/v1/assistant/questions, ask the assistant one question as the signed-in user (FR-001, FR-003,
// FR-006, FR-007, FR-008, FR-016, FR-021; contracts/assistant-bff.openapi.yaml `askAssistant`).
// The server has already settled the request id, the rate limit, the token and the hub-role check. This route:
//   1 checks the body: exactly `question`, 1 to 2,000 characters after trimming (400 naming `question`);
//   2 asks CON-11 once, with the user's own delegated token and the request id, within the 28,000 ms question budget;
//   3 decides the outcome (answer-view.ts) and reads every cited source as the user, for its title and level;
//   4 writes the one AI query entry (ai-query-entry.ts), then replies. Nothing is kept: no question, no answer.
// The source check of SCK-01 to SCK-07 (T026) and the AI switch (T029) join steps 3 and 2 in later tasks. Until then a
// source the hub cannot read as the user, or a citation that is not a hub record or document, withholds the whole
// answer (fail closed).
import type { AssistantCitation, AssistantPort } from "../../../../connectors/assistant/port";
import { QUESTION_MAX_CHARACTERS } from "../../../../connectors/assistant/port";
import type { DocumentPointer, DocumentRef } from "../../../../connectors/document-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import { TABLE_FIELDS, type TableName } from "../../../../packages/canonical-model/types";
import { readOne } from "../access/access-reads";
import { createAccessRequest, type AccessRequest } from "../access/access-request";
import type { AccessSettingsReader } from "../access/access-settings-reader";
import { entryDetailOf } from "../access/refusal-log";
import type { BackendAccessServices } from "../api/me-access-route";
import type { ProblemKind } from "../api/problem";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { AccessDiagnostics } from "../logging/access-diagnostics";
import { recordDoorFieldsOf } from "../records/record-door-fields";
import { writeAiQueryEntry, type LoggedSource } from "./ai-query-entry";
import {
  aiOutcomeOf, answerViewOf, failureViewOf, linkOf, plainTitleOf, TITLE_FIELD_OF_OTHER_TABLES,
  type AiOutcome, type AnswerSource, type AssistantAnswer, type Level,
} from "./answer-view";

/** The whole time one question may take, retries included (connector specification §6). */
export const QUESTION_BUDGET_MILLISECONDS = 28_000;

/** What the route needs from the assistant side, built by the caller for the profile's mode. */
export interface AssistantServices {
  /** CON-11, the only way to the assistant (FR-001). */
  connector: AssistantPort;
  /**
   * The user's own delegated token for the assistant, for this request. In simulated mode, a mock token for the
   * assistant's audience signed by the identity mock's run keys. Undefined: nothing is sent (`ai_unavailable`).
   */
  assistantTokenFor(claims: VerifiedClaims): string | undefined;
  /**
   * F-007's documents gateway as the user, for a document source's details. Absent, or undefined for this user, a
   * document source cannot be read and the answer is withheld (fail closed).
   */
  documentDetailsFor?(claims: VerifiedClaims, requestId: string): ((ref: DocumentRef) => Promise<ConnectorResult<DocumentPointer>>) | undefined;
}

/** What the server hands the route. */
export interface AskRouteDependencies {
  assistant: AssistantServices;
  access: BackendAccessServices;
  settingsReader: AccessSettingsReader;
  diagnostics: AccessDiagnostics;
  /** F-008's outbox, the one `startBackend` holds (closes the outbox gap). */
  securityEvents: SecurityEventOutbox;
}

export interface AskCall {
  claims: VerifiedClaims;
  requestId: string;
  body: unknown;
}

export type AskOutcome =
  | { kind: "answer"; body: AssistantAnswer }
  | { kind: "problem"; problem: ProblemKind; field?: string; retryAfterSeconds?: number };

/** The question, trimmed, when the body is exactly `{question}` within its limits; else undefined. */
export function questionOf(body: unknown): string | undefined {
  if (body === null || typeof body !== "object" || Array.isArray(body)) return undefined;
  const names = Object.keys(body);
  if (names.length !== 1 || names[0] !== "question") return undefined;
  const { question } = body as { question: unknown };
  if (typeof question !== "string" || question.length > QUESTION_MAX_CHARACTERS) return undefined;
  const trimmed = question.trim();
  return trimmed.length >= 1 ? trimmed : undefined;
}

/** The connector's call, or `timeout` when the question budget runs out first. */
async function withinBudget<T>(call: Promise<T>): Promise<T | "budget_exceeded"> {
  let timer: NodeJS.Timeout | undefined;
  const budget = new Promise<"budget_exceeded">((resolve) => { timer = setTimeout(() => resolve("budget_exceeded"), QUESTION_BUDGET_MILLISECONDS); });
  try {
    return await Promise.race([call, budget]);
  } finally {
    clearTimeout(timer);
  }
}

/** One source read as the user: what the reply shows and what the entry logs. */
interface ReadSource { shown: AnswerSource; logged: LoggedSource }

/** Why a source could not be shown: the hub may not show it (`denied`) or it is not a hub source (`unapproved`). */
type SourceRefusal = "denied" | "unapproved";

const isLevel = (value: unknown): value is Level => value === "general" || value === "sensitive" || value === "restricted";

/** The field a record's title is read from; undefined when the table has none (its plain name is then the title). */
function titleFieldOf(table: TableName): string | undefined {
  return recordDoorFieldsOf(table)?.nameField ?? TITLE_FIELD_OF_OTHER_TABLES[table];
}

/** A hub record read as the user through F-006's one read sequence (readOne), which also logs a restricted read. */
async function readRecordSource(request: AccessRequest, table: string, id: string): Promise<ReadSource | SourceRefusal> {
  if (!Object.hasOwn(TABLE_FIELDS, table)) return "unapproved";
  const name = table as TableName;
  const titleField = titleFieldOf(name);
  const read = await readOne(request, name, id, [...(titleField ? [titleField] : []), "scope", "sensitivity"]);
  if (read.status === "failure") return "denied";
  const { scope, sensitivity } = read.value as { scope?: unknown; sensitivity?: unknown };
  if (typeof scope !== "string" || !isLevel(sensitivity)) return "denied";
  // A hidden title field comes back masked: the plain table name is shown instead, never the hidden value.
  const value = titleField === undefined ? undefined : read.value[titleField];
  const title = (typeof value === "string" || typeof value === "number") && String(value).trim() !== "" ? String(value).slice(0, 400) : plainTitleOf(table);
  return {
    shown: { kind: "record", table, recordId: id, title, link: linkOf({ kind: "record", table, recordId: id }) },
    logged: { id, scope, sensitivity },
  };
}

/** A document read as the user through F-007's documents gateway, which checks its folder first. */
async function readDocumentSource(
  details: ((ref: DocumentRef) => Promise<ConnectorResult<DocumentPointer>>) | undefined, driveId: string, itemId: string,
): Promise<ReadSource | SourceRefusal> {
  if (!details) return "denied";
  const read = await details({ driveId, itemId });
  if (read.status === "failure" || read.value.title.trim() === "") return "denied";
  const { scope, sensitivity } = read.value.folder;
  return {
    shown: { kind: "document", driveId, itemId, title: read.value.title.slice(0, 400), link: linkOf({ kind: "document", driveId, itemId }) },
    logged: { id: `document:${driveId}:${itemId}`, scope, sensitivity },
  };
}

/**
 * Reads every cited source as the user, each once. Every source is read, with no stop at the first refusal, and
 * `denied` wins over `unapproved` (the rule T026 makes complete as SCK-07).
 */
async function readSources(dependencies: AskRouteDependencies, call: AskCall, citations: readonly AssistantCitation[]): Promise<ReadSource[] | SourceRefusal> {
  const token = dependencies.access.storeTokenFor(call.claims);
  if (token === undefined) return "denied";
  const request = createAccessRequest(
    { ...dependencies.access, settingsReader: dependencies.settingsReader, diagnostics: dependencies.diagnostics },
    { objectId: call.claims.oid, tokenGroups: call.claims.groups, requestId: call.requestId, signedInUser: { reference: call.claims.oid, token } },
  );
  const details = dependencies.assistant.documentDetailsFor?.(call.claims, call.requestId);
  const results: Array<ReadSource | SourceRefusal> = [];
  for (const citation of citations) {
    if (citation.kind === "record") results.push(await readRecordSource(request, citation.record.table, citation.record.id));
    else if (citation.kind === "document") results.push(await readDocumentSource(details, citation.document.driveId, citation.document.itemId));
    else results.push("unapproved");
  }
  if (results.includes("denied")) return "denied";
  if (results.includes("unapproved")) return "unapproved";
  return results as ReadSource[];
}

/** Answers one question; every path that passed the server's checks writes exactly one AI query entry. */
export async function askAssistant(dependencies: AskRouteDependencies, call: AskCall): Promise<AskOutcome> {
  /** Writes the entry, then gives the reply; a hub log that cannot be written is 503 with nothing shown. */
  const finish = async (aiOutcome: AiOutcome, sources: readonly LoggedSource[], reply: AskOutcome): Promise<AskOutcome> => {
    const logged = await writeAiQueryEntry(
      { accessLog: dependencies.access.accessLog, securityEvents: dependencies.securityEvents },
      { user: call.claims.oid, requestId: call.requestId, aiOutcome, sources },
    );
    return logged ? reply : { kind: "problem", problem: "unavailable" };
  };
  const plain = (outcome: AssistantAnswer["outcome"]): AskOutcome => ({ kind: "answer", body: { outcome, requestId: call.requestId } });

  const question = questionOf(call.body);
  if (question === undefined) return finish("bad_request", [], { kind: "problem", problem: "bad_request", field: "question" });

  const userToken = dependencies.assistant.assistantTokenFor(call.claims);
  if (userToken === undefined) return finish("ai_unavailable", [], plain("ai_unavailable"));

  const asked = await withinBudget(dependencies.assistant.connector.askQuestion(
    { questionText: question, requestIdentifier: call.requestId },
    { identity: { kind: "signed-in", reference: call.claims.oid }, userToken, requestContext: { requestIdentifier: call.requestId } },
  ));
  if (asked === "budget_exceeded") return finish("timeout", [], { kind: "problem", problem: "timeout" });
  if (asked.status === "failure") {
    const failure = failureViewOf(asked.error.category as Parameters<typeof failureViewOf>[0]);
    if (failure.kind === "outcome") return finish(failure.aiOutcome, [], plain(failure.outcome));
    const retryAfterSeconds = asked.error.retryAfterMilliseconds === undefined ? undefined : Math.ceil(asked.error.retryAfterMilliseconds / 1000);
    return finish(failure.aiOutcome, [], { kind: "problem", problem: failure.problem, retryAfterSeconds });
  }

  const view = answerViewOf(asked.value);
  if (view.outcome !== "answered") return finish(aiOutcomeOf(view.outcome), [], plain(view.outcome));
  const read = await readSources(dependencies, call, view.citations);
  if (read === "denied") return finish("denied", [], plain("answer_withheld"));
  if (read === "unapproved") return finish("withheld_unapproved_source", [], plain("answer_withheld"));
  return finish("answered", read.map((source) => source.logged), {
    kind: "answer",
    body: { outcome: "answered", requestId: call.requestId, aiGenerated: true, answerText: view.answerText, sources: read.map((source) => source.shown) },
  });
}

/**
 * DEC-F019-13: a request to this route refused before it is a question (no or unverified token, or over the
 * backend's per-client limit) is written once to F-006's access log as a refusal naming no one: nothing an
 * unverified request says is trusted. It gets no AI query entry. A verified user with no hub role is already
 * written by the server's own refusal step.
 */
export async function logRefusalBeforeQuestion(access: BackendAccessServices, requestId: string): Promise<void> {
  await access.accessLog.write({
    caller: "unverified", requestId, action: "read", outcome: "refused", receipt: "role", recordIds: [], recordCount: 0,
    detail: entryDetailOf(requestId),
  });
}
