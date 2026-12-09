// The user's kept files that are not stored yet (FR-021, FR-024; data-model §9.2 and §11).
//
// An attempt is made only inside a request of the signed-in owner: the confirm, which tries the first 10, and the
// session tick's retry, which tries at most 10 that are due. Both hold the user's attachment lock, so a file is never
// tried by two requests at once.
//
// More files than the confirm change set holds are named on one "remainder row". Each follow-up set creates up to 59 of
// their rows and takes their keys off the remainder row in one write, so a file is never lost or listed twice.
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { isAttachmentHeld, withAttachmentLock } from "./capture-locks";
import { ownItems, ownWaitingAttachments } from "./capture-records";
import { followUpsOf, TRIED_AT_CONFIRM, type FollowUp, type WaitingFacts } from "./confirm-writes";
import { attachmentKeyOf, listedFileOf } from "./fit-to-column";
import { tryStore } from "./store-attachment";
import {
  afterFailure, afterMailFailure, endRow, OPEN_STATES, openInteractionOf, ROW_FIELDS, writeLogged, type AttachmentContext,
  type AttachmentState,
} from "./waiting-row";

const MOST_FILES_A_RETRY = 10;
const PAGE_SIZE = 100;
const KEY = /.{16}/g;

/** What one retry did, as counts only. */
export interface RetryRun {
  state: "ran" | "running";
  stored: number;
  stillWaiting: number;
  failed: number;
}

/**
 * Writes the follow-up change sets in order. A set that fails ends the work: the confirm has already happened, and the
 * remainder row still names what is owed.
 * @returns the remainder row's version after the last set, or the failure that stopped the work
 */
async function writeFollowUps(
  context: AttachmentContext, remainder: { id: string; version: string }, followUps: FollowUp[],
): Promise<{ version: string } | ConnectorFailureResult> {
  let { version } = remainder;
  for (const { references, keysLeft } of followUps) {
    const update: ChangeSetWrite = {
      action: "update", table: "waiting-attachment", id: remainder.id, version,
      changes: keysLeft ? { pendingFileKeys: keysLeft } : { pendingFileKeys: null, state: "archived" },
    };
    const written = await writeLogged(context, [...references, update], { table: "waiting-attachment", id: remainder.id });
    if (written.status === "failure") return written;
    version = written.value.written[written.value.written.length - 1].version;
  }
  return { version };
}

/** Writes the rows a remainder row still owes, finding each file again in the email. */
async function finishRemainder(context: AttachmentContext, row: StoredRecord): Promise<AttachmentState> {
  const found = await openInteractionOf(context, row);
  if ("failure" in found) return afterFailure(context, row, found.failure);
  if (!found.interaction) return endRow(context, row, "interaction_closed");
  if (!context.mail) return afterFailure(context, row, { category: "unavailable" });
  const message = await context.mail.readSavedMessage(String(row.messageRef));
  if (message.status === "failure") return afterMailFailure(context, row, message.error);
  // A new row's id comes from the item's id, as at confirm.
  const items = await ownItems(context.reader.request, { where: { interaction: String(row.interaction) }, pageSize: 1 });
  if (items.status === "failure") return afterFailure(context, row, items.error);
  const [item] = items.value.records;
  if (!item) return afterFailure(context, row, { category: "not_found" });

  const owed: string[] = String(row.pendingFileKeys ?? "").match(KEY) ?? [];
  const files = message.value.attachments.filter((file) => listedFileOf(file).not === null)
    .map((file) => ({ key: attachmentKeyOf(file.attachmentRef), attachmentRef: file.attachmentRef, name: file.name }))
    .filter((file) => owed.includes(file.key));
  const notFound = owed.filter((key) => !files.some((file) => file.key === key)).join("");
  const user = await context.reader.user();
  const waiting: WaitingFacts = {
    itemId: item.id, interactionId: String(row.interaction), messageRef: String(row.messageRef), user: user.hubUserId,
    scope: String(row.scope), sensitivity: String(row.sensitivity), confirmedAt: context.now,
  };
  // These are due at once: the position says the confirm is not about to try them.
  const written = await writeFollowUps(context, row, followUpsOf(waiting, files, TRIED_AT_CONFIRM, notFound));
  if ("status" in written) return afterFailure(context, row, written.error);
  // A file the email no longer has stays on the row, which is kept so the user can be told.
  return notFound ? endRow(context, { ...row, version: written.version }, "retries_used_up") : "stored";
}

/**
 * Tries the files the confirm tries itself, and writes the rows that did not fit in the confirm change set.
 * @param remainder the remainder row as the confirm left it, with the sets that finish it
 * @returns the state of each tried file, by its row id; a file that is not there was not tried and is waiting
 */
export function storeAtConfirm(
  context: AttachmentContext, rowIds: readonly string[], remainder?: { id: string; version: string; followUps: FollowUp[] },
): Promise<Map<string, AttachmentState>> {
  const { objectId } = context.reader.request.caller;
  return withAttachmentLock(objectId, async () => {
    if (remainder) await writeFollowUps(context, remainder, remainder.followUps);
    const states = new Map<string, AttachmentState>();
    for (const id of rowIds) {
      const read = await ownWaitingAttachments(context.reader.request, { where: { id }, fields: ROW_FIELDS, pageSize: 1 });
      const row = read.status === "success" ? read.value.records[0] : undefined;
      // A row that cannot be read now is still due, so the next retry takes it.
      if (row) states.set(id, await tryStore(context, row));
    }
    return states;
  });
}

/** The user's rows that are due now, the longest due first. Only rows the user can read are ever tried. */
async function dueRows(context: AttachmentContext): Promise<StoredRecord[]> {
  const due: StoredRecord[] = [];
  let cursor: string | undefined;
  do {
    const page = await ownWaitingAttachments(context.reader.request, {
      orderBy: { field: "nextAttemptAt", direction: "asc" }, fields: ROW_FIELDS, pageSize: PAGE_SIZE, cursor,
    });
    if (page.status === "failure") break;
    for (const row of page.value.records) {
      if (Date.parse(String(row.nextAttemptAt)) > context.now.getTime()) return due;
      if (OPEN_STATES.includes(String(row.attachmentState))) due.push(row);
    }
    cursor = page.value.nextCursor;
  } while (cursor !== undefined);
  return due;
}

async function runDue(context: AttachmentContext): Promise<RetryRun> {
  // Remainder rows first, so the files they name can be tried in this same retry.
  for (const row of (await dueRows(context)).filter((due) => due.pendingFileKeys)) await finishRemainder(context, row);
  const run: RetryRun = { state: "ran", stored: 0, stillWaiting: 0, failed: 0 };
  const files = (await dueRows(context)).filter((row) => !row.pendingFileKeys).slice(0, MOST_FILES_A_RETRY);
  for (const row of files) {
    const state = await tryStore(context, row);
    if (state === "stored") run.stored += 1;
    else if (OPEN_STATES.includes(state)) run.stillWaiting += 1;
    else run.failed += 1;
  }
  return run;
}

/** The session tick's retry. While the user's files are being tried already, it does nothing and says so. */
export async function retryDue(context: AttachmentContext): Promise<RetryRun> {
  const { objectId } = context.reader.request.caller;
  if (isAttachmentHeld(objectId)) return { state: "running", stored: 0, stillWaiting: 0, failed: 0 };
  return withAttachmentLock(objectId, () => runDue(context));
}
