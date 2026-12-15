// F-035 T013 (FR-016, FR-019; research R-05; data-model.md section 1): every id the activity doors choose themselves, as a
// UUID version 5 under one F-035 namespace, passed to the store as the new row's id. The same inputs always give the same id,
// so a retry, a second tab and a second door call each meet the row already written, read it back and write nothing twice.
// An id is made only from values the change itself fixes. It never holds the time a door was called.
import { uuidVersion5 } from "../assistant/document-log-id";

/** Fixed for good: F-031 and F-032 may read these rows by id. A random uuid with no meaning of its own. */
const ACTIVITY_NAMESPACE = "5b0e7c3a-91d4-4f62-a8c1-2e6d9f40b7a5";

// Each kind of id starts with its own word, so two kinds can never give the same id for the same values.
const idOf = (...parts: ReadonlyArray<string | undefined>): string => uuidVersion5(ACTIVITY_NAMESPACE, parts.map((part) => part ?? "").join(":"));

/** An activity entry: the record, the change, the revision the change creates, and the related record and person it names. */
export function activityId(change: { record: string; change: string; revision: string; related?: string; person?: string }): string {
  return idOf("activity", change.record, change.change, change.revision, change.related, change.person);
}

/** A follow: one row per user and record, ever. */
export function followId(follow: { follower: string; recordTable: string; record: string }): string {
  return idOf("follow", follow.follower, follow.recordTable, follow.record);
}

/** A mention row: one notice per colleague per record per Canberra calendar day (DEC-F035-11). */
export function mentionRowId(mention: { author: string; recipient: string; recordTable: string; record: string; canberraDay: string }): string {
  return idOf("mention", mention.author, mention.recipient, mention.recordTable, mention.record, mention.canberraDay);
}

/** The key the rows of one send share: the author and the request's Idempotency-Key. */
export function mentionKeyOf(send: { author: string; idempotencyKey: string }): string {
  return idOf("mention-key", send.author, send.idempotencyKey);
}

/** A noted mark: one row per user and item. */
export function notedMarkId(mark: { notedBy: string; itemKind: string; itemId: string }): string {
  return idOf("noted", mark.notedBy, mark.itemKind, mark.itemId);
}

/** An overdue item (worked out, never stored): the commitment and the due date it is overdue for. */
export function overdueItemId(overdue: { commitment: string; dueDate: string }): string {
  return idOf("overdue", overdue.commitment, overdue.dueDate);
}
