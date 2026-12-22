// F-019 T022: POST /api/v1/assistant/questions, ask the assistant one question as the signed-in user (FR-001, FR-003,
// FR-006, FR-007, FR-008, FR-016, FR-021; contracts/assistant-bff.openapi.yaml `askAssistant`).
// The server has already settled the request id, the rate limit, the token and the hub-role check. This route:
//   1 checks the body: exactly `question`, 1 to 2,000 characters after trimming (400 naming `question`);
//   2 asks CON-11 once, with the user's own delegated token and the request id, within the 28,000 ms question budget;
//   3 decides the outcome (answer-view.ts) and checks every cited source as the user (source-check.ts), which also
//     gives each source's title and level; any failure withholds the whole answer;
//   4 writes the one AI query entry (ai-query-entry.ts), then replies. Nothing is kept: no question, no answer.
// Before step 2 the AI switch is read as the user (ai-switch.ts, T029): off, nothing is sent. Step 3's source check
// is SCK-01 to SCK-07 (source-check.ts, T026).
import type { AssistantCitation, AssistantPort } from "../../../../connectors/assistant/port";
import { QUESTION_MAX_CHARACTERS } from "../../../../connectors/assistant/port";
import type { DocumentPointer, DocumentRef } from "../../../../connectors/document-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import { createAccessRequest } from "../access/access-request";
import type { AccessSettingsReader } from "../access/access-settings-reader";
import { entryDetailOf } from "../access/refusal-log";
import type { BackendAccessServices } from "../api/me-access-route";
import type { ProblemKind } from "../api/problem";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { AccessDiagnostics } from "../logging/access-diagnostics";
import { writeAiQueryEntry, type LoggedSource } from "./ai-query-entry";
import { aiSettingMissingLine, readAiSwitch } from "./ai-switch";
import { aiOutcomeOf, answerViewOf, failureViewOf, type AiOutcome, type AssistantAnswer, type ReplyView } from "./answer-view";
import { checkSources, type CheckedSource, type SourceCheckResult } from "./source-check";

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

/** The assistant's answer, once the AI has answered (before any source is read). */
export type AnsweredView = Extract<ReplyView, { outcome: "answered" }>;

/** What the source check read about one source, for the interface's step to judge (F-029 D1). */
export interface SourceFact {
  kind: "record" | "document";
  table?: string;
  scope?: string;
  sensitivity?: string;
  title: string;
  id: string;
}

/**
 * F-029's extra step. Only the assistant interface passes one; the Ask pane passes none, and then this route behaves
 * exactly as before. It runs after every source has passed the check as the user, and may hold the answer back.
 */
export interface InterfaceStep {
  /** The client id of the other assistant that asked, from the verified token. It is written on every entry of this question. */
  askingAssistant: string;
  classifyAnswered(view: AnsweredView, facts: SourceFact[]): "send" | "ask_in_hub";
}

/** What the server hands the route. */
export interface AskRouteDependencies {
  assistant: AssistantServices;
  access: BackendAccessServices;
  settingsReader: AccessSettingsReader;
  diagnostics: AccessDiagnostics;
  /** F-008's outbox, the one `startBackend` holds (closes the outbox gap). */
  securityEvents: SecurityEventOutbox;
  /** Where the `ai_setting_missing` diagnostic line goes; standard output when not given. */
  writeDiagnostic?: (line: string) => void;
  /** F-029: given only by the assistant interface's route. */
  interfaceStep?: InterfaceStep;
}

export interface AskCall {
  claims: VerifiedClaims;
  requestId: string;
  body: unknown;
}

/** What the interface's step turns an answer into. Only the interface's own reply mapping reads it; the Ask pane never gets it. */
export interface AskInHubAnswer {
  outcome: "ask_in_hub";
  requestId: string;
}

export type AskOutcome =
  | { kind: "answer"; body: AssistantAnswer | AskInHubAnswer }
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

/** The connector's call, or `timeout` when the question budget runs out first. F-020's proposal request keeps the same budget. */
export async function withinBudget<T>(call: Promise<T>): Promise<T | "budget_exceeded"> {
  let timer: NodeJS.Timeout | undefined;
  const budget = new Promise<"budget_exceeded">((resolve) => { timer = setTimeout(() => resolve("budget_exceeded"), QUESTION_BUDGET_MILLISECONDS); });
  try {
    return await Promise.race([call, budget]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * The source check (source-check.ts) as this user: their own record reads and documents gateway. A user the hub holds
 * no store token for can read nothing, so every answer to them is withheld as `denied` (fail closed).
 */
async function checkSourcesAsUser(dependencies: AskRouteDependencies, call: AskCall, citations: readonly AssistantCitation[]): Promise<SourceCheckResult> {
  const token = dependencies.access.storeTokenFor(call.claims);
  if (token === undefined) return { kind: "denied" };
  const records = createAccessRequest(
    { ...dependencies.access, settingsReader: dependencies.settingsReader, diagnostics: dependencies.diagnostics },
    { objectId: call.claims.oid, tokenGroups: call.claims.groups, requestId: call.requestId, signedInUser: { reference: call.claims.oid, token } },
  );
  return checkSources({ records, documentDetails: dependencies.assistant.documentDetailsFor?.(call.claims, call.requestId) }, citations);
}

/**
 * Whether AI is on for this question, read as the user (ai-switch.ts). A missing or invalid switch is off, and the
 * payload-free diagnostic `ai_setting_missing` is written (data-model §4); a store that cannot be read is unavailable.
 */
export async function readAiSwitchAsUser(dependencies: AskRouteDependencies, call: AskCall): Promise<"on" | "off" | "unavailable"> {
  const token = dependencies.access.storeTokenFor(call.claims);
  if (token === undefined) return "unavailable";
  const read = await readAiSwitch(dependencies.access.gateway.forUser({ reference: call.claims.oid, token }, call.requestId));
  if (read.kind === "unavailable") return "unavailable";
  if (read.missing) (dependencies.writeDiagnostic ?? ((line) => { process.stdout.write(`${line}\n`); }))(aiSettingMissingLine(call.requestId));
  return read.enabled ? "on" : "off";
}

/** What the source check read about each source, in the words of `SourceFact`. */
function factsOf(sources: readonly CheckedSource[]): SourceFact[] {
  return sources.map(({ shown, logged }) => ({
    kind: shown.kind,
    ...(shown.kind === "record" ? { table: shown.table } : {}),
    scope: logged.scope,
    sensitivity: logged.sensitivity,
    title: shown.title,
    id: logged.id,
  }));
}

/** Answers one question; every path that passed the server's checks writes exactly one AI query entry. */
export async function askAssistant(dependencies: AskRouteDependencies, call: AskCall): Promise<AskOutcome> {
  /** Writes the entry, then gives the reply; a hub log that cannot be written is 503 with nothing shown. */
  const finish = async (aiOutcome: AiOutcome, sources: readonly LoggedSource[], reply: AskOutcome): Promise<AskOutcome> => {
    const logged = await writeAiQueryEntry(
      { accessLog: dependencies.access.accessLog, securityEvents: dependencies.securityEvents },
      {
        user: call.claims.oid, requestId: call.requestId, aiOutcome, sources,
        ...(dependencies.interfaceStep ? { askingAssistant: dependencies.interfaceStep.askingAssistant } : {}),
      },
    );
    return logged ? reply : { kind: "problem", problem: "unavailable" };
  };
  const plain = (outcome: AssistantAnswer["outcome"]): AskOutcome => ({ kind: "answer", body: { outcome, requestId: call.requestId } });

  const question = questionOf(call.body);
  if (question === undefined) return finish("bad_request", [], { kind: "problem", problem: "bad_request", field: "question" });

  // The AI switch, read as the user once per question and never again after the assistant replies: a question
  // already sent is finished even if the switch goes off meanwhile (spec edge case). Off sends nothing (FR-018).
  const aiSwitch = await readAiSwitchAsUser(dependencies, call);
  if (aiSwitch === "unavailable") return finish("unavailable", [], { kind: "problem", problem: "unavailable" });
  if (aiSwitch === "off") return finish("ai_switched_off", [], plain("ai_switched_off"));

  const userToken = dependencies.assistant.assistantTokenFor(call.claims);
  if (userToken === undefined) return finish("ai_unavailable", [], plain("ai_unavailable"));

  const asked = await withinBudget(dependencies.assistant.connector.askQuestion(
    { questionText: question, requestIdentifier: call.requestId },
    { identity: { kind: "signed-in", reference: call.claims.oid }, userToken, requestContext: { requestIdentifier: call.requestId } },
  ));
  if (asked === "budget_exceeded") return finish("timeout", [], { kind: "problem", problem: "timeout" });
  if (asked.status === "failure") {
    const failure = failureViewOf(asked.error.category);
    if (failure.kind === "outcome") return finish(failure.aiOutcome, [], plain(failure.outcome));
    const retryAfterSeconds = asked.error.retryAfterMilliseconds === undefined ? undefined : Math.ceil(asked.error.retryAfterMilliseconds / 1000);
    return finish(failure.aiOutcome, [], { kind: "problem", problem: failure.problem, retryAfterSeconds });
  }

  const view = answerViewOf(asked.value);
  if (view.outcome !== "answered") return finish(aiOutcomeOf(view.outcome), [], plain(view.outcome));
  // Nothing of the answer leaves the hub until every source passes the check as this user (FR-004).
  const checked = await checkSourcesAsUser(dependencies, call, view.citations);
  // `denied` is logged with `permissionTest=failed`, so SYS-011 raises the alert (ai-query-entry.ts).
  if (checked.kind === "denied") return finish("denied", [], plain("answer_withheld"));
  if (checked.kind === "unapproved") return finish("withheld_unapproved_source", [], plain("answer_withheld"));
  const logged = checked.sources.map((source) => source.logged);
  // F-029: the interface may hold a fully checked answer back. The Ask pane has no step, so this never runs for it.
  if (dependencies.interfaceStep?.classifyAnswered(view, factsOf(checked.sources)) === "ask_in_hub") {
    return finish("ask_in_hub", logged, { kind: "answer", body: { outcome: "ask_in_hub", requestId: call.requestId } });
  }
  return finish("answered", logged, {
    kind: "answer",
    body: { outcome: "answered", requestId: call.requestId, aiGenerated: true, answerText: view.answerText, sources: checked.sources.map((source) => source.shown) },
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
