// F-019 T022: the AI query entry, one per question (FR-007; ADR-F019-04; data-model §5). Two records, written with
// the backend service identity so logging never depends on the asker's rights:
//   1 an F-006 access-log entry, action `ai-query`, naming the cited sources by id and the `aiOutcome`;
//   2 an F-008 `ai.query` security event in the hub's outbox, keyed on the request id.
// Neither has a field that could hold the question or the answer: only ids, counts, levels and the outcome code.
import type { SecurityEventOutbox } from "../../../../packages/security-domain/src/ports";
import { buildSecurityEvent } from "../../../../packages/security-domain/src/events/security-event";
import type { AccessLog } from "../access/access-log";
import { mostRestrictiveOf, resultsOf, type AiOutcome, type Level } from "./answer-view";

/** The door every assistant event names (F-008 detail grammar). */
export const ASSISTANT_DOOR = "assistant";
/** The table both records name: a question is not a hub record, so it is named by its request id (data-model §5.1). */
export const QUESTION_TABLE = "assistant_question";

/** One source read for the answer, as the entry names it. */
export interface LoggedSource {
  /**
   * A record's id, or `document:<driveId>:<itemId>`. F-006's writer keeps an id only in its uuid form (AM-15), so a
   * document id is stored as `invalid:<length>`: the open conflict with data-model §5.2 in implementation-notes.
   */
  id: string;
  scope: string;
  sensitivity: Level;
}

export interface AiQueryEntry {
  /** The asker's directory id, from the verified token. */
  user: string;
  requestId: string;
  aiOutcome: AiOutcome;
  /** The sources the answer was built from; empty for every outcome but `answered`. */
  sources: readonly LoggedSource[];
}

export interface AiQueryEntryDependencies {
  accessLog: AccessLog;
  securityEvents: SecurityEventOutbox;
  now?: () => Date;
}

/** The event's detail: the outcome, the door, the request and the row count; `permissionTest=failed` only for `denied`. */
export function eventDetailOf(entry: AiQueryEntry): string {
  const detail = `step=${entry.aiOutcome};door=${ASSISTANT_DOOR};requestId=${entry.requestId};rows=${entry.sources.length}`;
  return entry.aiOutcome === "denied" ? `${detail};permissionTest=failed` : detail;
}

/**
 * Writes both records. True when both were written; false when either could not be, and the caller then answers
 * `503 unavailable` with nothing shown (data-model §1, the `unavailable` row).
 */
export async function writeAiQueryEntry(dependencies: AiQueryEntryDependencies, entry: AiQueryEntry): Promise<boolean> {
  const { eventResult, entryOutcome } = resultsOf(entry.aiOutcome);
  const written = await dependencies.accessLog.write({
    caller: { objectId: entry.user },
    requestId: entry.requestId,
    action: "ai-query",
    outcome: entryOutcome,
    recordTable: QUESTION_TABLE,
    recordIds: entry.sources.map((source) => source.id),
    recordCount: entry.sources.length,
    detail: `aiOutcome=${entry.aiOutcome}`,
  });
  if (!written.written) return false;

  const level = mostRestrictiveOf(entry.sources);
  const time = (dependencies.now ?? (() => new Date()))().toISOString();
  try {
    const event = buildSecurityEvent({
      time, source: "srih-hub", type: "ai.query", user: entry.user, scope: level.scope, sensitivity: level.sensitivity,
      record: { table: QUESTION_TABLE, id: entry.requestId }, result: eventResult, detail: eventDetailOf(entry),
    });
    await dependencies.securityEvents.insert(`ai.query:${entry.requestId}`, event, time);
    return true;
  } catch {
    return false;
  }
}
