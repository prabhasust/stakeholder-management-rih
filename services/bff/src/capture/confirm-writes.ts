// Cuts the writes of one confirm into change sets of at most 60 (FR-016, FR-021; data-model §9 and §9.2). Pure: nothing
// is read or written here.
//
// The first set is all or nothing: the interaction, the item, the rate record, and a waiting row for each kept file that
// fits. If they do not all fit, its last place holds a "remainder row" naming the other files by key, so the fact that
// they are still owed is saved with the interaction. Each follow-up set then writes the missing rows and takes their keys
// off the remainder row.
import { createHash } from "node:crypto";
import type { ChangeSetWrite } from "../../../../connectors/record-store/port";

const MOST_WRITES = 60;
/** The confirm tries this many files itself, so a tick leaves them alone for a while (§9.2). */
export const TRIED_AT_CONFIRM = 10;
const LEFT_TO_CONFIRM_MILLISECONDS = 10 * 60_000;
const MOST_NAME = 255;

/** A file the user chose to keep: its key on the item, and what the mail read at confirm calls it. */
export interface KeptFile {
  key: string;
  attachmentRef: string;
  name: string;
}

/** What every waiting row of one confirm holds. */
export interface WaitingFacts {
  itemId: string;
  interactionId: string;
  messageRef: string;
  user: string;
  scope: string;
  sensitivity: string;
  confirmedAt: Date;
}

export interface ConfirmParts {
  interactionWrites: ChangeSetWrite[];
  itemUpdate: ChangeSetWrite;
  waiting: WaitingFacts;
}

export interface FollowUp {
  /** The waiting rows to create, at most 59: the set also holds the one change to the remainder row. */
  references: ChangeSetWrite[];
  /** The keys still owed once this set is written; empty for the last one. */
  keysLeft: string;
}

export interface ConfirmChangeSets {
  confirm: ChangeSetWrite[];
  /** The id of the remainder row in `confirm`, when there is one. */
  remainderId?: string;
  followUps: FollowUp[];
}

/** An id that is always the same for the same item and part, so a repeat can never make a second row. */
function rowIdOf(itemId: string, part: string): string {
  const hex = createHash("sha256").update(`${itemId}:${part}`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

function waitingRow(waiting: WaitingFacts, id: string, dueAt: Date, fields: Record<string, string>): ChangeSetWrite {
  const { interactionId, messageRef, user, scope, sensitivity } = waiting;
  return {
    action: "create", table: "waiting-attachment", id,
    fields: {
      user, interaction: interactionId, messageRef, ...fields, attachmentState: "waiting", attempts: 0, countedFailures: 0,
      nextAttemptAt: dueAt.toISOString(), delayAlerted: false, labelAlerted: false, scope, sensitivity,
    },
  };
}

/** The waiting row of one file. Its id is also the id the stored document will have. */
function referenceTo(waiting: WaitingFacts, file: KeptFile, position: number): ChangeSetWrite {
  const id = rowIdOf(waiting.itemId, file.key);
  const delay = position < TRIED_AT_CONFIRM ? LEFT_TO_CONFIRM_MILLISECONDS : 0;
  return waitingRow(waiting, id, new Date(waiting.confirmedAt.getTime() + delay), {
    attachmentRef: file.attachmentRef, attachmentName: file.name.slice(0, MOST_NAME), hubDocumentId: id,
  });
}

const keysOf = (files: readonly KeptFile[]): string => files.map((file) => file.key).join("");

export function confirmChangeSets(
  parts: ConfirmParts, rateRecord: { id: string; version: string } | undefined, keptFiles: readonly KeptFile[],
): ConfirmChangeSets {
  const { waiting } = parts;
  const confirm: ChangeSetWrite[] = [...parts.interactionWrites, parts.itemUpdate];
  if (rateRecord) confirm.push({ action: "update", table: "capture-rate", ...rateRecord, changes: { confirmed: true } });

  const references = keptFiles.map((file, position) => referenceTo(waiting, file, position));
  const room = MOST_WRITES - confirm.length;
  if (references.length <= room) return { confirm: [...confirm, ...references], followUps: [] };

  const inConfirm = room - 1;
  const remainderId = rowIdOf(waiting.itemId, "remainder");
  const dueAt = new Date(waiting.confirmedAt.getTime() + LEFT_TO_CONFIRM_MILLISECONDS);
  confirm.push(...references.slice(0, inConfirm), waitingRow(waiting, remainderId, dueAt, {
    attachmentRef: "", attachmentName: "", pendingFileKeys: keysOf(keptFiles.slice(inConfirm)),
  }));
  return { confirm, remainderId, followUps: followUpsOf(waiting, keptFiles.slice(inConfirm), inConfirm) };
}

/**
 * The follow-up sets that write the waiting rows of `files`.
 * @param firstPosition the place of the first of these files among all the kept ones
 * @param keysNotFound keys whose file is no longer in the message; they stay on the remainder row after the last set
 */
export function followUpsOf(
  waiting: WaitingFacts, files: readonly KeptFile[], firstPosition: number, keysNotFound = "",
): FollowUp[] {
  const followUps: FollowUp[] = [];
  for (let from = 0; from < files.length; from += MOST_WRITES - 1) {
    const to = from + MOST_WRITES - 1;
    followUps.push({
      references: files.slice(from, to).map((file, index) => referenceTo(waiting, file, firstPosition + from + index)),
      keysLeft: keysOf(files.slice(to)) + keysNotFound,
    });
  }
  return followUps;
}

/** The ids of the waiting rows the confirm tries itself: those of the first files kept. */
export function idsTriedAtConfirm(itemId: string, keptFiles: readonly KeptFile[]): string[] {
  return keptFiles.slice(0, TRIED_AT_CONFIRM).map((file) => rowIdOf(itemId, file.key));
}
