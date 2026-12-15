// F-035 T032 (FR-019, FR-020; data-model.md section 3): what one caller sees of "Noted" on one feed item, worked out from the
// noted-mark rows of that item. Pure: the door reads the rows and the access answers, this only decides who sees what.
// - `myMark` is the caller's own mark, while it is still on.
// - `notedBy` is for the item's actor (or a mention's author) alone: who noted it, oldest first, at most 50, leaving out
//   anyone who may no longer open the record. Everyone else gets null. A system entry has no actor, so no one gets a list.
// - A mention's author also sees, for each colleague the mention reached, when they noted it, or null if they have not.
// No count, score or rank is ever worked out here (OI-F035-01).

/** The fields of a stored noted mark that these views read. */
export interface NotedRow {
  notedBy: string;
  itemAuthor: string | null;
  itemKind: string;
  itemId: string;
  noted: boolean;
  notedOn: string;
}

export interface HubUserRef {
  id: string;
  displayName: string;
}

export interface NotedEntry {
  colleague: HubUserRef;
  notedOn: string;
}

export interface MentionRecipient {
  colleague: HubUserRef;
  notedOn: string | null;
}

export interface NotedView {
  myMark: { notedOn: string } | null;
  notedBy: NotedEntry[] | null;
}

/** The longest "Noted by" list (the contract's `maxItems`). */
export const MAX_NOTED_BY = 50;

const byNotedOn = (first: NotedRow, second: NotedRow): number => Date.parse(first.notedOn) - Date.parse(second.notedOn);

/** The marks that are still on, oldest first. */
const activeMarks = (marks: readonly NotedRow[]): NotedRow[] => marks.filter((row) => row.noted).sort(byNotedOn);

export interface NotedViewInput {
  /** The signed-in user. */
  me: string;
  /** The item's actor, or a mention's author; null for a system entry. */
  itemActor: string | null;
  /** Every mark row of this item, whoever made it, as the store returned them to the caller. */
  marks: readonly NotedRow[];
  /** Whether a colleague may still open the item's record (decided again now, F-006). */
  mayStillOpen(user: string): boolean;
  refOf(user: string): HubUserRef;
}

export function notedViewOf(input: NotedViewInput): NotedView {
  const active = activeMarks(input.marks);
  const own = active.find((row) => row.notedBy === input.me);
  const myMark = own ? { notedOn: own.notedOn } : null;

  // The list is for the actor only, and a system entry has none.
  if (input.itemActor === null || input.itemActor !== input.me) return { myMark, notedBy: null };

  const notedBy = active
    .filter((row) => row.notedBy !== input.me && input.mayStillOpen(row.notedBy))
    .slice(0, MAX_NOTED_BY)
    .map((row) => ({ colleague: input.refOf(row.notedBy), notedOn: row.notedOn }));
  return { myMark, notedBy };
}

export interface MentionRecipientsInput {
  /** The colleagues the author's mention reached (from the mention rows, one per colleague). */
  reached: readonly string[];
  marks: readonly NotedRow[];
  mayStillOpen(user: string): boolean;
  refOf(user: string): HubUserRef;
}

/** For a mention's author: each reached colleague who may still open the record, with the time they noted it or null. */
export function mentionRecipientsOf(input: MentionRecipientsInput): MentionRecipient[] {
  const active = activeMarks(input.marks);
  return input.reached
    .filter((user) => input.mayStillOpen(user))
    .map((user) => ({ colleague: input.refOf(user), notedOn: active.find((row) => row.notedBy === user)?.notedOn ?? null }));
}
