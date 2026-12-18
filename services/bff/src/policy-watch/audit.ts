// F-045 T020 (FR-014, NFR-DAT-01; data-model.md section 7): the access-log entry of each change a user makes on the watch.
// A change is written through F-006's change step: the `allowed` entry first, then the store call, so a change the log cannot
// record is never made (fail closed, `log_unavailable`). The event word goes in the entry's `door` key, because the access log's
// detail has a closed list of keys and `door` takes a plain word. ASSUMPTION: a new key would need a change request on F-006's log
// schema, which F-045 does not have, so the existing key is used (recorded in implementation-notes.md for a person to decide).
// No receipt id, title or name is ever put in the detail: only the event word and the request id.
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { entryDetailOf } from "../access/refusal-log";
import { withChangeLogged } from "../access/access-logging-steps";
import type { AccessRequest } from "../access/access-request";

type LoggedAction = "create" | "edit" | "delete";

/** What each event writes: the action (a removal is `delete` here and `archive` in the log) and the table the entry names. */
export const WATCH_AUDIT_EVENTS = {
  suggestionAccepted: { action: "create", recordTable: "srih_watchdecision" },
  suggestionRejected: { action: "create", recordTable: "srih_watchdecision" },
  watchLinkMade: { action: "create", recordTable: "srih_watchitemissue" },
  watchLinkRemoved: { action: "delete", recordTable: "srih_watchitemissue" },
  receiptRecorded: { action: "create", recordTable: "srih_watchreceipt" },
  receiptStatusStored: { action: "edit", recordTable: "srih_watchreceipt" },
  // The watch read's own writes are the store's change history, not an access-log write by the job (data-model section 7).
  watchItemStored: { action: "edit", recordTable: "srih_watchitem" },
} as const satisfies Record<string, { action: LoggedAction; recordTable: string }>;

export type WatchAuditEvent = keyof typeof WATCH_AUDIT_EVENTS;
export const WATCH_EVENT_NAMES = Object.keys(WATCH_AUDIT_EVENTS) as WatchAuditEvent[];

/** The `detail` an event's entry carries. */
export const watchDetailOf = (event: WatchAuditEvent, requestId: string): string => entryDetailOf(requestId, undefined, event);

/**
 * One change with its entry. `id` is the changed record when it exists already (a removal, a status store); a create passes
 * undefined and its entry is written again, naming the record, once the store has made it.
 */
export function writeWatchChange<T>(
  request: AccessRequest, event: WatchAuditEvent, id: string | undefined, call: () => Promise<ConnectorResult<T>>, newIdOf?: (created: T) => string,
): Promise<ConnectorResult<T>> {
  const { action, recordTable } = WATCH_AUDIT_EVENTS[event];
  return withChangeLogged(request, { operation: event, action, storeTable: recordTable, id, call, newIdOf, event });
}
