// F-020 T010: the caps on one AI proposal (data-model.md 5.1, DEC-F020-05). Numbers live here and nowhere else, so
// a change to a cap is one reviewed line and T009 checks that the worst case still fits the column.
// FR-002, FR-015, FR-026.

/** `aiProposal` is a string column of at most 8,000 characters (data-model 2). */
export const AI_PROPOSAL_COLUMN_LIMIT = 8000;

/** How many values of each repeating field one proposal may hold; later ones are dropped (data-model 5.1). */
export const PROPOSAL_CAPS = { topics: 5, people: 10, organisations: 5, roles: 25, deadlines: 5 } as const;

/** One log row per value: 1 summary + 1 sentiment + the capped lists = 52, and a change set never holds more (T035). */
export const MOST_ROWS = 52;

/** A summary longer than this is dropped, not shown for editing (PC-07, DEC-F020-14). */
export const MOST_SUMMARY = 4000;

/** The most characters of an email or meeting body sent to the assistant; the rest is cut as written (FR-004). */
export const MOST_BODY_SENT = 32000;

/** Names the proposal mentions that the hub does not know, kept so the review can show them (data-model 2.1). */
export const MOST_NOT_KNOWN_NAMES = 10;
export const MOST_NAME_LENGTH = 80;
