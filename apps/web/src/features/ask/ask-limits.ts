// The one limit the Ask pane checks itself (F-028 FR-009). The backend checks it again and answers 400 naming
// `question` (F-019 DEC-F019-06), so this check only saves a trip.

/** The longest question, in characters, after trimming. */
export const QUESTION_LIMIT = 2000;
