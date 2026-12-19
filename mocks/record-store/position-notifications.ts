// The notification rows a position's submit, approve or return writes in the same step as the change (F-032 CR-F032-04, ADR-F032-04,
// RS-45; FR-003, FR-043). A copy of the store's rule: early warning only (NFR-INT-11).
//
// Two steps. `readNotifications` checks the shape of the `Notifications` input and nothing else, so a bad body is a 400 before the
// store looks at anything. `judgeNotifications` then judges every row on its own, as a signed-in user's create (RS-45 and the generic
// create rules), before the change is made: one row that fails refuses the whole call and nothing is written, so there is never an
// event without its rows or the reverse. The rows are written inside the commit, after the change, in the same all-or-nothing step.
import { NOTIFICATIONS, judgeNotificationCreate } from "./notification-rules";
import type { Change } from "./position-action-call";
import { badRequestReply, type Reply } from "./reply";
import { prepareCreate } from "./record-rules";
import type { OperationContext } from "./operation-context";
import type { ColumnValues, StoredRow } from "./store";

const MAX_ROWS = 50;
const UUID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
/** The kind each change raises. Any other change takes no notifications. */
const KIND_OF_CHANGE: Partial<Record<Change, string>> = { submit: "position-submitted", approve: "position-approved", return: "position-returned" };
const ROW_PROPERTIES = ["Id", "EventKey", "Kind", "Recipient", "RaisedBy", "RaisedOn"];
const MAX_EVENT_KEY_CHARACTERS = 200;

const badInput = (text: string): Reply => badRequestReply(`SRIH:RS-40:srih_notifications ${text}`);

/** The 400 for a `Notifications` input the contract does not allow, or undefined when it is allowed or absent. */
export function readNotifications(change: Change, body: ColumnValues): Reply | undefined {
  const rows = body.Notifications;
  if (rows === undefined) return undefined;
  if (KIND_OF_CHANGE[change] === undefined) return badInput("The Change takes no notifications.");
  if (!Array.isArray(rows) || rows.length > MAX_ROWS) return badInput(`Notifications is a list of at most ${MAX_ROWS} rows.`);
  for (const row of rows) {
    if (typeof row !== "object" || row === null || Array.isArray(row)) return badInput("A notification is an object.");
    const entry = row as Record<string, unknown>;
    if (Object.keys(entry).some((name) => !ROW_PROPERTIES.includes(name))) return badInput("A notification has an input the contract does not name.");
    if (ROW_PROPERTIES.some((name) => typeof entry[name] !== "string" || entry[name] === "")) return badInput("A notification holds all six inputs as text.");
    if (!UUID.test(String(entry.Id)) || !UUID.test(String(entry.Recipient)) || !UUID.test(String(entry.RaisedBy))) return badInput("Id, Recipient and RaisedBy are ids.");
    if (String(entry.EventKey).length > MAX_EVENT_KEY_CHARACTERS || Number.isNaN(Date.parse(String(entry.RaisedOn)))) return badInput("EventKey or RaisedOn is not accepted.");
    if (entry.Kind !== KIND_OF_CHANGE[change]) return badInput("The Kind is not the one this Change raises.");
  }
  return undefined;
}

export interface JudgedNotifications {
  refusal?: Reply;
  /** Writes the rows the judging accepted. A row whose id the store already holds is left as it is: one row per event and person. */
  write(): void;
}

const nothingToWrite: JudgedNotifications = { write: () => undefined };

/** Judges every row as a user's create about this position, and returns what to write once the change is made. */
export function judgeNotifications(context: OperationContext, position: StoredRow, body: ColumnValues): JudgedNotifications {
  const rows = body.Notifications;
  if (!Array.isArray(rows) || rows.length === 0) return nothingToWrite;
  const accepted: Array<{ id: string; columns: ColumnValues }> = [];
  for (const row of rows as Array<Record<string, string>>) {
    const id = row.Id.toLowerCase();
    const sent: ColumnValues = {
      srih_eventkey: row.EventKey, srih_kind: row.Kind, srih_recordtable: "position", srih_record: position.id, srih_recipient: row.Recipient.toLowerCase(),
      srih_raisedby: row.RaisedBy.toLowerCase(), srih_raisedon: row.RaisedOn, srih_teamsstate: "pending",
    };
    const judged = judgeNotificationCreate(context, sent);
    if (judged.refusal) return { refusal: judged.refusal, write: () => undefined };
    const outcome = prepareCreate(context, NOTIFICATIONS, id, judged.body);
    if (outcome.refusal) return { refusal: outcome.refusal, write: () => undefined };
    accepted.push({ id, columns: outcome.body });
  }
  return {
    write: () => {
      for (const row of accepted) if (!context.store.find(NOTIFICATIONS, row.id)) context.store.insert(NOTIFICATIONS, row.id, row.columns, context.userId);
    },
  };
}
