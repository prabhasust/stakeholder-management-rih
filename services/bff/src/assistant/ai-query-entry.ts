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
/** The door of a question that came from another assistant through F-029's interface (F-008 detail grammar). */
export const ASSISTANT_INTERFACE_DOOR = "assistant-interface";
/** The table both records name: a question is not a hub record, so it is named by its request id (data-model §5.1). */
export const QUESTION_TABLE = "assistant_question";
/** F-030: the door and the table a briefing entry names (data-model section 11). */
export const BRIEFING_DOOR = "briefing";

/** One source read for the answer, as the entry names it. */
export interface LoggedSource {
  /**
   * A record's uuid, or for a document the v5 uuid of `<driveId>:<itemId>` (`document-log-id.ts`): both are uuids,
   * the only form F-006's writer keeps (AM-15; data-model §5.2, pr feedback 1).
   */
  id: string;
  scope: string;
  sensitivity: Level;
}

/**
 * F-020 (data-model section 9): a capture proposal request is about one capture item, so its entry names that item, not a
 * question, and says how many rows the request stored. The item's own scope and level go on the event.
 */
export interface CaptureSubject {
  door: "capture";
  /** The store's table name of the item (the access log and the event allow only letters, digits and underscores). */
  table: string;
  id: string;
  rows: number;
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
  /** Set by the capture door; the assistant's questions leave it out. */
  subject?: CaptureSubject;
  /** F-030 (data-model section 11): a briefing entry names its own door and table (`briefing`) and lists its sources like a question's. */
  briefing?: true;
  /** F-029: the client id of the other assistant that asked, from the verified token. Left out for the Ask pane. */
  askingAssistant?: string;
}

export interface AiQueryEntryDependencies {
  accessLog: AccessLog;
  securityEvents: SecurityEventOutbox;
  now?: () => Date;
}

/** The asking assistant as a detail part, or nothing for a question the Ask pane sent. */
const askingAssistantPartOf = (entry: AiQueryEntry): string => (entry.askingAssistant === undefined ? "" : `;askingAssistant=${entry.askingAssistant}`);

/**
 * The event's detail: the outcome, the door, the request and the row count, and the asking assistant when there is one;
 * `permissionTest=failed` only for `denied`. A capture subject sets the door; else a question from another assistant
 * is the interface's door, and anything else is the Ask pane's.
 */
export function eventDetailOf(entry: AiQueryEntry): string {
  const questionDoor = entry.askingAssistant === undefined ? ASSISTANT_DOOR : ASSISTANT_INTERFACE_DOOR;
  const door = entry.subject?.door ?? (entry.briefing ? BRIEFING_DOOR : questionDoor);
  const rows = entry.subject?.rows ?? entry.sources.length;
  const detail = `step=${entry.aiOutcome};door=${door};requestId=${entry.requestId};rows=${rows}${askingAssistantPartOf(entry)}`;
  return entry.aiOutcome === "denied" ? `${detail};permissionTest=failed` : detail;
}

/**
 * Writes both records. True when both were written; false when either could not be, and the caller then answers
 * `503 unavailable` with nothing shown (data-model §1, the `unavailable` row).
 */
export async function writeAiQueryEntry(dependencies: AiQueryEntryDependencies, entry: AiQueryEntry): Promise<boolean> {
  const { eventResult, entryOutcome } = resultsOf(entry.aiOutcome);
  const { subject } = entry;
  const written = await dependencies.accessLog.write({
    caller: { objectId: entry.user },
    requestId: entry.requestId,
    action: "ai-query",
    outcome: entryOutcome,
    recordTable: subject?.table ?? (entry.briefing ? BRIEFING_DOOR : QUESTION_TABLE),
    recordIds: subject ? [subject.id] : entry.sources.map((source) => source.id),
    recordCount: subject ? 1 : entry.sources.length,
    detail: `aiOutcome=${entry.aiOutcome}${askingAssistantPartOf(entry)}`,
  });
  if (!written.written) return false;

  const level = subject ?? mostRestrictiveOf(entry.sources);
  const time = (dependencies.now ?? (() => new Date()))().toISOString();
  try {
    const event = buildSecurityEvent({
      time, source: "srih-hub", type: "ai.query", user: entry.user, scope: level.scope, sensitivity: level.sensitivity,
      record: { table: subject?.table ?? (entry.briefing ? BRIEFING_DOOR : QUESTION_TABLE), id: subject?.id ?? entry.requestId }, result: eventResult, detail: eventDetailOf(entry),
    });
    await dependencies.securityEvents.insert(`ai.query:${entry.requestId}`, event, time);
    return true;
  } catch {
    return false;
  }
}
