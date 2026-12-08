// One waiting row and what an attempt does to it (data-model §11, DEC-F018-06; FR-024, BRU-12).
//
// A service that is down, slow or throttling never ends the retries: after the 8th attempt support is told once and the
// attempts become hourly. Any other failure is counted, and the 8th ends the retries. Every change to a row is made with
// the version just read, so two requests cannot both write it.
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorError, ConnectorResult } from "../../../../connectors/shared/result";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import { isRemoved } from "../interactions/interaction-view";
import type { UserMail } from "../outlook/mail-gateway";
import { raiseCaptureAlert, type CaptureRecording } from "./capture-logging";
import type { CaptureAccess } from "./capture-access";
import type { UserDocuments } from "../documents/documents-gateway";

/** What an attempt is made with: the signed-in user's own mailbox and documents. */
export interface AttachmentContext extends CaptureRecording {
  /** The door that asked, for the access log. */
  operation: "confirmCaptureItem" | "retryWaitingAttachments";
  mail?: UserMail;
  documents?: UserDocuments;
}

export type AttachmentState =
  | "waiting" | "label_not_applied" | "stored" | "email_gone" | "retries_used_up" | "interaction_closed";

/** The states a row can still be tried in. */
export const OPEN_STATES: readonly string[] = ["waiting", "label_not_applied"];

export const ROW_FIELDS = [
  "interaction", "messageRef", "attachmentRef", "attachmentName", "hubDocumentId", "pendingFileKeys", "attachmentState",
  "attempts", "countedFailures", "nextAttemptAt", "delayAlerted", "labelAlerted", "scope", "sensitivity",
];

export type Failure = Pick<ConnectorError, "category" | "retryAfterMilliseconds">;

const SERVICE_TROUBLE: readonly string[] = ["unavailable", "timeout", "throttled"];
const MOST_ATTEMPTS = 8;
const SOON_MILLISECONDS = 10 * 60_000;
const HOURLY_MILLISECONDS = 60 * 60_000;

type AlertReason = "label_not_applied" | "still_waiting" | "retries_used_up" | "interaction_closed";

function alert(context: AttachmentContext, row: StoredRecord, reason: AlertReason): Promise<void> {
  return raiseCaptureAlert(context, {
    flow: "capture-attachment", reason, record: { table: "srih_waitingattachment", id: row.id },
    scope: String(row.scope), sensitivity: row.sensitivity as CaptureAccess["sensitivity"],
  });
}

/** Writes a change set as the user, with the access log entry of the record it is about. */
export function writeLogged(
  context: AttachmentContext, writes: ChangeSetWrite[], about: { table: "waiting-attachment" | "document"; id: string },
) {
  const isNew = about.table === "document";
  return withChangeLogged(context.reader.request, {
    operation: context.operation, action: isNew ? "create" : "edit", storeTable: storeTableOf(about.table),
    id: isNew ? undefined : about.id, newIdOf: isNew ? () => about.id : undefined,
    call: () => context.reader.applyChangeSet(writes),
  });
}

export const rowUpdate = (row: StoredRecord, changes: Record<string, unknown>): ChangeSetWrite =>
  ({ action: "update", table: "waiting-attachment", id: row.id, version: row.version, changes });

/** A write that fails leaves the row as it was: it is still due, and the next retry tries it again. */
async function saveRow(context: AttachmentContext, row: StoredRecord, changes: Record<string, unknown>): Promise<void> {
  await withChangeLogged(context.reader.request, {
    operation: context.operation, action: "edit", storeTable: storeTableOf("waiting-attachment"), id: row.id,
    call: () => context.reader.request.store.updateRecord("waiting-attachment", row.id, row.version, changes),
  });
}

/** Ends the retries of a row. The user is told on the interaction; support is told where it is theirs to act on. */
export async function endRow(
  context: AttachmentContext, row: StoredRecord, state: "email_gone" | "retries_used_up" | "interaction_closed",
  changes: Record<string, unknown> = {},
): Promise<AttachmentState> {
  await saveRow(context, row, { ...changes, attachmentState: state });
  if (state !== "email_gone") await alert(context, row, state);
  return state;
}

/**
 * Records one attempt that failed and says when the next one is.
 * @param state `label_not_applied` when the file was stored but not labelled; otherwise the row keeps its state
 */
export async function afterFailure(
  context: AttachmentContext, row: StoredRecord, failure: Failure, state = String(row.attachmentState) as AttachmentState,
): Promise<AttachmentState> {
  const attempts = Number(row.attempts) + 1;
  const serviceTrouble = SERVICE_TROUBLE.includes(failure.category);
  const countedFailures = Number(row.countedFailures) + (serviceTrouble ? 0 : 1);
  if (countedFailures >= MOST_ATTEMPTS) return endRow(context, row, "retries_used_up", { attempts, countedFailures });

  const usualWait = serviceTrouble && attempts >= MOST_ATTEMPTS ? HOURLY_MILLISECONDS : SOON_MILLISECONDS;
  const wait = Math.max(usualWait, failure.retryAfterMilliseconds ?? 0);
  const delayed = serviceTrouble && attempts >= MOST_ATTEMPTS && row.delayAlerted !== true;
  const newlyUnlabelled = state === "label_not_applied" && row.labelAlerted !== true;
  await saveRow(context, row, {
    attachmentState: state, attempts, countedFailures, nextAttemptAt: new Date(context.now.getTime() + wait).toISOString(),
    ...(delayed ? { delayAlerted: true } : {}), ...(newlyUnlabelled ? { labelAlerted: true } : {}),
  });
  if (delayed) await alert(context, row, "still_waiting");
  if (newlyUnlabelled) await alert(context, row, "label_not_applied");
  return state;
}

/** A mailbox that no longer has the email ends the retries; any other mail failure is an attempt that failed. */
export function afterMailFailure(context: AttachmentContext, row: StoredRecord, failure: Failure): Promise<AttachmentState> {
  return failure.category === "not_found" ? endRow(context, row, "email_gone") : afterFailure(context, row, failure);
}

/** The interaction of a row, as the user may open it now. A removed one is as closed as a hidden one. */
export async function openInteractionOf(
  context: AttachmentContext, row: StoredRecord,
): Promise<{ interaction: StoredRecord | undefined } | { failure: Failure }> {
  const read = await context.reader.readOne(
    "interaction", String(row.interaction), ["status", "state", "removal", "responsiblePerson", "scope", "sensitivity"],
  );
  if (!read.ok) return { failure: (read.failure as Extract<ConnectorResult<never>, { status: "failure" }>).error };
  const interaction = read.value === undefined || isRemoved(read.value) ? undefined : read.value;
  return { interaction };
}
