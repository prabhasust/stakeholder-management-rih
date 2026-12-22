// F-030 (data-model sections 7, 8 and 11): the real connections behind `AiLineDeps` for one door call. The assistant is asked as the
// signed-in user within the question budget; the source check reads as the user; the AI query entry and the log rows are written with the
// backend's own identities, so logging never depends on the asker's rights. A test builds `AiLineDeps` itself and plants any reply.
import { randomUUID } from "node:crypto";
import type { RegisterReader } from "../register/register-reads";
import { writeAiQueryEntry } from "../assistant/ai-query-entry";
import { failureViewOf } from "../assistant/answer-view";
import { withinBudget } from "../assistant/ask-route";
import { checkSources } from "../assistant/source-check";
import { uuidVersion5 } from "../assistant/document-log-id";
import { writeBriefingRows } from "./ai-log-rows";
import type { AiLineDeps, AskedAssistant, MeetingSubjectId } from "./ai-lines";
import type { BriefingDoorCall, BriefingDoorServices } from "./briefing-doors";

/** The namespace of the uuid a meeting is given for the assistant. Fixed for good, so one event always has one id. A random uuid with no meaning. */
const BRIEFING_MEETING_NAMESPACE = "9c4e1b7a-3d52-4f08-b6a1-0e8d27c5f394";

/** A meeting's id for the assistant: a uuid made from the event id, so no calendar id leaves the hub (data-model section 10). */
export const meetingSubjectIdOf: MeetingSubjectId = (eventId) => uuidVersion5(BRIEFING_MEETING_NAMESPACE, eventId);

/** The connections for one call, or undefined when this backend has no assistant or no event outbox (then no call is made). */
export function aiLineDepsOf(services: BriefingDoorServices, call: BriefingDoorCall, reader: RegisterReader): AiLineDeps | undefined {
  const { ai, securityEvents } = services;
  if (ai === undefined || securityEvents === undefined) return undefined;
  const now = services.now ?? (() => new Date());
  return {
    user: call.claims.oid,
    now,
    newId: randomUUID,
    async askAssistant(request): Promise<AskedAssistant> {
      const userToken = ai.assistant.assistantTokenFor(call.claims);
      if (userToken === undefined) return { kind: "failed", outcome: "ai_unavailable" };
      const asked = await withinBudget(ai.assistant.connector.proposeBriefingLines(request, {
        identity: { kind: "signed-in", reference: call.claims.oid }, userToken, requestContext: { requestIdentifier: request.requestIdentifier },
      }));
      if (asked === "budget_exceeded") return { kind: "failed", outcome: "timeout" };
      if (asked.status === "failure") return { kind: "failed", outcome: failureViewOf(asked.error.category).aiOutcome };
      return { kind: "reply", reply: asked.value };
    },
    checkSources: (citations) => checkSources({ records: reader.request }, citations),
    writeEntry: (entry) => writeAiQueryEntry(
      { accessLog: services.access.accessLog, securityEvents, now },
      { user: call.claims.oid, requestId: entry.requestId, aiOutcome: entry.outcome, sources: entry.sources, briefing: true },
    ),
    writeRows: (rows) => writeBriefingRows(services.access, call.requestId, rows),
  };
}
