// What a person decided about one AI value (F-020 T045; FR-010). Kept in its own file so both the form's values and the
// code that reads them can name it without importing each other.

/**
 * The commitment a person completed from a draft (FR-020): the draft's parts with the due date and the owner they set. The owner is a
 * hub user, as F-021's is; `ownerName` is only for showing it.
 */
export interface CompletedCommitment {
  title: string;
  madeBy: "client" | "stakeholder";
  owner: string;
  ownerName: string;
  dueDate: string;
  status: "open";
}

/** `edit` holds what the person typed or chose in place of the AI's value; it is set only when `state` is "edited". */
export interface Decision {
  state: "accepted" | "edited" | "rejected";
  edit?: string;
  /** Set when a draft commitment was accepted with its due date and owner. */
  commitment?: CompletedCommitment;
}

/** The decisions of one review, by the value's id (the hub's `valueId`). A value with no entry is still waiting. */
export type Decisions = Record<string, Decision>;
