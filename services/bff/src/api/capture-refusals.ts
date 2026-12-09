// The replies of the capture item doors that refuse, each with the contract's field and words
// (contracts/capture-bff.openapi.yaml). Kept here so the source, confirm and dismiss doors say the same thing.
import type { ProblemKind } from "./problem";
import type { RegisterDoorOutcome } from "./register-door-call";

const refusal = (kind: ProblemKind, field: string, detail: string): RegisterDoorOutcome =>
  ({ kind: "problem", problem: { kind, field, detail } });

export const ITEM_CLOSED = refusal("conflict", "item_closed", "This item is no longer waiting. Open your capture inbox again.");
export const RANGE_TOO_LONG = refusal("bad_request", "range_too_long", "Choose a period of at most one year.");
export const NOTES_NOT_ALLOWED = refusal("not_allowed", "notes_not_allowed", "Your role cannot add notes.");
export const NOTE_MASKED =refusal("not_allowed", "note_masked", "Your role cannot see these notes, so this item can only be dismissed.");
export const SOURCE_GONE = refusal(
  "conflict", "source_gone", "The email is no longer in your mailbox, so this item cannot be confirmed. You can dismiss it.",
);
export const SOURCE_UNAVAILABLE = refusal("unavailable", "source_unavailable", "The original can't be opened right now. Try again later.");
export const TOO_MANY_LINKS = refusal(
  "bad_request", "people", "You can link up to 27 people here. Add the others on the interaction after saving.",
);
export const ATTACHMENT_NOT_LISTED = refusal(
  "bad_request", "attachments", "The list of attachments does not match this item. Open it again.",
);
export const ALREADY_RECORDED = refusal(
  "conflict", "already_recorded", "This is already recorded as an interaction. Open the item again to see it.",
);
