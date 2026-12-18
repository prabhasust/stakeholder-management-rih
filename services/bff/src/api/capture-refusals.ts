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
// F-020 (CR-F020-03 a; contracts/ai-capture-bff.openapi.yaml x-srih-reasons): the refusals of the `ai` part of a confirm. Each
// names the field `ai`, and says nothing of any value except the names of those the user was shown and has not decided.
export const AI_VALUE_UNKNOWN = refusal("bad_request", "ai", "An AI suggestion on this page is no longer available. Open the item again.");
export const AI_OUTCOME_MISMATCH = refusal("bad_request", "ai", "An AI suggestion changed on this page. Open the item again.");
export const SENTIMENT_MASKED = refusal("not_allowed", "ai", "Your role cannot set sentiment.");
// F-020 T052 (AC-07): the three refusals of a commitment made from a draft. The last one says F-021's words for the owner rule.
export const COMMITMENT_INCOMPLETE = refusal(
  "bad_request", "ai", "A commitment needs a title, who made it, an owner, a due date and a status before you accept it.",
);
export const COMMITMENTS_NOT_ALLOWED = refusal("not_allowed", "ai", "Your role cannot create commitments.");
export const OWNER_CANNOT_OWN = refusal(
  "bad_request", "ai",
  "This person can't own this commitment. The owner must be able to open it and update commitments — an engager, an S&E lead or a data steward.",
);
const MOST_DETAIL = 500;
export const aiValuesUnresolved = (names: readonly string[]): RegisterDoorOutcome =>
  refusal("bad_request", "ai", `Decide on each AI suggestion before saving - ${names.join(", ")}.`.slice(0, MOST_DETAIL));

export const ALREADY_RECORDED = refusal(
  "conflict", "already_recorded", "This is already recorded as an interaction. Open the item again to see it.",
);
