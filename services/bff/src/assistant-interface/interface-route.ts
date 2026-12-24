// The assistant interface's two routes (F-029 data-model section 2, steps IFC-06 to IFC-12; contracts/assistant-interface.openapi.yaml).
// The server has already settled the request id, the rate limit, the token, the hub role and the client class (IFC-01 to IFC-05).
// This file does what is left, in order:
//   IFC-06 the asking assistant (the token's `azp`) is on the profile's approved list (the server checks it first, before it reads
//          the body; it is checked again here so that this file never asks for a caller nobody approved)
//   IFC-08 the body is exactly `{question}`, 1 to 2,000 characters after trimming
//   IFC-09 the AI switch is read as the user; off, F-019's path answers `ai_switched_off` before any name is read
//   IFC-10 the question names nobody the user may open (the name check); if it does, the fixed ask-in-the-hub reply, nothing sent
//   IFC-11 F-019's own ask path, with the interface's step (the reply class) added
// Nothing of the question or the answer is kept or put in a reply or a problem.
import { QUESTION_MAX_CHARACTERS } from "../../../../connectors/assistant/port";
import { createAccessControlledRecords } from "../access/access-controlled-records";
import { writeAiQueryEntry } from "../assistant/ai-query-entry";
import { askAssistant, readAiSwitchAsUser, type AskCall, type AskRouteDependencies, type InterfaceStep } from "../assistant/ask-route";
import type { ProblemKind } from "../api/problem";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { LogReason } from "../logging/auth-log";
import { createNameCheck, textNamesAny } from "./name-check";
import { classOfReply, isDeliverableClass } from "./reply-class";
import { interfaceReplyOf, type InterfaceAnswer } from "./reply-mapping";
import { INTERFACE_MESSAGES } from "./interface-messages";

export interface InterfaceRouteDependencies extends AskRouteDependencies {
  /** The client ids of the approved assistants, read from the profile once at start (never from a request). */
  approvedAssistantClientIds: readonly string[];
}

export interface InterfaceCall {
  claims: VerifiedClaims;
  requestId: string;
  body: unknown;
}

/** A refused request: the server writes the one refusal entry and the problem; no AI query entry is written. */
export interface InterfaceRefusal {
  kind: "refused";
  problem: ProblemKind;
  reason: LogReason;
  field?: "question" | "body";
}

export type InterfaceOutcome = InterfaceAnswer | InterfaceRefusal;

/** The question, trimmed, or the field that is at fault. The problem never repeats what was sent. */
function questionFrom(body: unknown): { question: string } | { field: "question" | "body" } {
  if (body === null || typeof body !== "object" || Array.isArray(body)) return { field: "body" };
  const names = Object.keys(body);
  if (names.length !== 1 || names[0] !== "question") return { field: "body" };
  const { question } = body as { question: unknown };
  if (typeof question !== "string") return { field: "body" };
  const trimmed = question.trim();
  if (trimmed.length < 1 || trimmed.length > QUESTION_MAX_CHARACTERS) return { field: "question" };
  return { question: trimmed };
}

/** POST /api/v1/assistant-interface/questions: one question, asked as the signed-in user. */
export async function askOnBehalfOfUser(dependencies: InterfaceRouteDependencies, call: InterfaceCall): Promise<InterfaceOutcome> {
  const askingAssistant = call.claims.azp;
  if (askingAssistant === undefined || !dependencies.approvedAssistantClientIds.includes(askingAssistant)) {
    return { kind: "refused", problem: "not_allowed", reason: "assistant_not_approved" };
  }
  const checked = questionFrom(call.body);
  if ("field" in checked) return { kind: "refused", problem: "bad_request", reason: "bad_request", field: checked.field };
  const { question } = checked;
  // F-019's path is given the trimmed question, so a question with spaces round it is judged by its trimmed length, as IFC-08 says.
  const askCall: AskCall = { claims: call.claims, requestId: call.requestId, body: { question } };

  /** Writes the one AI query entry of a question the name check settled; a log that cannot be written is 503 (nothing shown). */
  const finish = async (aiOutcome: "ask_in_hub" | "unavailable", answer: InterfaceAnswer): Promise<InterfaceAnswer> => {
    const logged = await writeAiQueryEntry(
      { accessLog: dependencies.access.accessLog, securityEvents: dependencies.securityEvents },
      { user: call.claims.oid, requestId: call.requestId, aiOutcome, sources: [], askingAssistant },
    );
    return logged ? answer : { kind: "problem", problem: "unavailable" };
  };

  // IFC-09: with the switch off, F-019's path answers before any name is read (spec edge case).
  if ((await readAiSwitchAsUser(dependencies, askCall)) !== "on") {
    return interfaceReplyOf(await askAssistant({ ...dependencies, interfaceStep: stepWith(askingAssistant, undefined) }, askCall));
  }

  // IFC-10: one read of the people this user may open, as the user, used for the question and again for the reply (NCK-01, NCK-05).
  const token = dependencies.access.storeTokenFor(call.claims);
  if (token === undefined) return finish("unavailable", { kind: "problem", problem: "unavailable" });
  const records = createAccessControlledRecords({ ...dependencies.access, settingsReader: dependencies.settingsReader, diagnostics: dependencies.diagnostics })
    .forCaller({ objectId: call.claims.oid, tokenGroups: call.claims.groups, requestId: call.requestId, signedInUser: { reference: call.claims.oid, token } });
  const names = await createNameCheck(records).names();
  if (names.kind === "unavailable") return finish("unavailable", { kind: "problem", problem: "unavailable" });
  if (textNamesAny(question, names.names)) {
    return finish("ask_in_hub", { kind: "reply", body: { outcome: "ask_in_hub", requestId: call.requestId, message: INTERFACE_MESSAGES.ask_in_hub } });
  }

  // IFC-11 and IFC-12: F-019's path, then the reply class on an answer.
  return interfaceReplyOf(await askAssistant({ ...dependencies, interfaceStep: stepWith(askingAssistant, names.names) }, askCall));
}

/** The interface's step for F-019's path: an answer is sent only when its class is general or sensitive (RCL-01 to RCL-09). */
function stepWith(askingAssistant: string, names: readonly string[] | undefined): InterfaceStep {
  return {
    askingAssistant,
    classifyAnswered(view, facts) {
      // No name list means the check never ran: the reply cannot be judged, so it is not sent (RCL-09).
      const list = names === undefined ? ({ kind: "unavailable" } as const) : ({ kind: "names", names } as const);
      const replyClass = classOfReply({
        answerText: view.answerText,
        sources: facts.map((fact) => ({ kind: fact.kind, table: fact.table, scope: fact.scope, sensitivity: fact.sensitivity, title: fact.title })),
        names: list,
      });
      return isDeliverableClass(replyClass) ? "send" : "ask_in_hub";
    },
  };
}
