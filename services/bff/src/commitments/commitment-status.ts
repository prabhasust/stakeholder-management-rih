// F-021 T030, T042, T044 (FR-007 to FR-009, FR-029; data-model.md sections 1.2 and 2): the status rules and the history
// rows. Nothing here reads or writes the store: the doors do, as the signed-in user, and this file says what to write.
// - Done and Cancelled each need a note (the closure note or the reason), checked before any store call.
// - A closing sets who and when; a reopen clears the commitment's note, who and when. The history row keeps the note.
// - A change of due date, owner or status writes one history row in the same change set as the change (RS-22: rows are
//   only ever created).
import type { ChangeSetWrite, RecordFields } from "../../../../connectors/record-store/port";
import type { CommitmentRefusal } from "../api/commitment-problems";
import type { StatusChange } from "./commitment-write-input";
import type { CommitmentStatus } from "./commitment-page";

export type HistoryField = "due-date" | "owner" | "status";

const isClosing = (status: CommitmentStatus) => status === "done" || status === "cancelled";
const hasText = (text: string | undefined) => typeof text === "string" && text.trim() !== "";

/**
 * The first rule a status change breaks, before any store call: a closing needs its note, and a status that is not a
 * closing takes none (`closureNote` is refused for open and in-progress).
 */
export function statusProblem(wanted: StatusChange): { reason: CommitmentRefusal; field: string } | undefined {
  if (wanted.status === "done" && !hasText(wanted.closureNote)) return { reason: "closure_note_required", field: "closureNote" };
  if (wanted.status === "cancelled" && !hasText(wanted.closureNote)) return { reason: "cancel_reason_required", field: "closureNote" };
  if (!isClosing(wanted.status) && wanted.closureNote !== undefined) return { reason: "not_on_list", field: "closureNote" };
  return undefined;
}

/** The columns a status change writes. A closing records who and when; a reopen empties all three (FR-009). */
export function statusFieldsOf(wanted: StatusChange, closedBy: string, now: Date): RecordFields {
  if (isClosing(wanted.status)) return { status: wanted.status, closureNote: wanted.closureNote!.trim(), closedBy, closedOn: now.toISOString() };
  // The note column holds text only, so it is emptied, not nulled; the page reads empty text back as no note.
  return { status: wanted.status, closureNote: "", closedBy: null, closedOn: null };
}

/** What a history row needs besides the commitment: the change, who made it and when. */
export interface HistoryChange {
  field: HistoryField;
  fromValue: string | null;
  toValue: string;
  /** The note given on a status row to Done or Cancelled. */
  closureNote?: string;
  actedBy: string;
  actedOn: Date;
}

/** One history row as a write of a change set. Its scope and level are the commitment's (RS-02), so none is sent. */
export function historyWrite(id: string, commitmentId: string, change: HistoryChange): ChangeSetWrite {
  return {
    action: "create", table: "commitment-history", id,
    fields: {
      commitment: commitmentId, field: change.field, fromValue: change.fromValue, toValue: change.toValue,
      ...(change.closureNote === undefined ? {} : { closureNote: change.closureNote.trim() }),
      actedBy: change.actedBy, actedOn: change.actedOn.toISOString(),
    },
  };
}

/** The three rows that start a commitment's history: its due date, its owner and its status, each from nothing (data-model 1.2). */
export function firstHistory(commitment: { dueDate: string; owner: string; status: string }, actedBy: string, actedOn: Date): HistoryChange[] {
  return [
    { field: "due-date", fromValue: null, toValue: commitment.dueDate, actedBy, actedOn },
    { field: "owner", fromValue: null, toValue: commitment.owner, actedBy, actedOn },
    { field: "status", fromValue: null, toValue: commitment.status, actedBy, actedOn },
  ];
}
