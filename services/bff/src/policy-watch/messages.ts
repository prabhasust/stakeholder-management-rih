// F-045 T020 (UI-F045-01 to UI-F045-12; contracts/policy-watch-ui.md section 3): the words a refusal or a note shows, spelled once.
// Plain English, never the word "scope" (FS 9.6), and none repeats what a caller typed (a receipt id, a title or a name).
// A message with a blank takes only a role name, an outcome or a public consultation title the server chose, never caller input.

export const WATCH_MESSAGES = {
  /** UI-F045-01: 403 on any action. */
  notQ4: "You can view this item but cannot change its links. Ask an S&E Lead or Data Steward.",
  /** UI-F045-03: 409 `not_suggested`. */
  notSuggested: "This is no longer a suggestion for this item. You can still link a record by hand.",
  /** UI-F045-04: 400 `link_target_not_found`. */
  linkTargetNotFound: "We could not find that record. Check the name and try again.",
  /** UI-F045-05: 400 on `receiptId`. The text never holds the input. */
  receiptWrongForm: "A receipt number starts with RCPT- and has 8 more capital letters or numbers, for example RCPT-1A2B3C4D. Check the receipt from the portal and try again.",
  /** UI-F045-06: 409 `receipt_not_found`. */
  receiptNotFound: "The portal has no submission with that receipt number. Check the number on your receipt email and try again.",
  /** UI-F045-08: 503 on a write. */
  writeUnavailable: "We could not save this just now. Nothing was changed. Try again in a minute.",
  /** UI-F045-09: an Administrator adds another source. */
  sourceNotApproved: "Only the two simulated public sources can be listed until a real source has a recorded approval. Ask the product owner to record the approval first.",
  /** UI-F045-12: a fresh receipt status is shown but was not saved. */
  statusNotSaved: "This is the latest status. We could not save it just now, so nothing else was changed.",
} as const;

/** UI-F045-02: 409 `already_decided`. `role` is a role name and `outcome` is the stored decision, both from the store. */
export const alreadyDecidedText = (outcome: "accepted" | "rejected", role: string): string =>
  `This suggestion was already ${outcome} by ${role}. Nothing else was changed.`;

/** UI-F045-07: 409 `receipt_other_consultation`. `title` is the other consultation's public title. */
export const receiptOtherConsultationText = (title: string): string => `That receipt is for '${title}'. Record it on that consultation instead.`;
