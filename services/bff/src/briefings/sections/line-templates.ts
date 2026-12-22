// F-030 (data-model section 4): the fixed wording of every "From records" line, in one file. A builder fills a template with values
// read from records; it never writes wording of its own. Values go in as plain text. A value over 400 characters is cut with "…" and
// the line says so, so nothing is cut without being said. A position's body is the exception: it is quoted whole (FR-006).

export const VALUE_LIMIT = 400;
export const SHORTENED_NOTE = " (shortened; open the source for the full text)";

/** A value for a template: text, cut at the limit. The second part says whether it was cut. */
export function fitted(value: unknown): { text: string; cut: boolean } {
  const text = typeof value === "string" ? value.trim() : value === undefined || value === null ? "" : String(value);
  return text.length > VALUE_LIMIT ? { text: `${text.slice(0, VALUE_LIMIT - 1)}…`, cut: true } : { text, cut: false };
}

/**
 * Ends a piece of text with a full stop, unless it already ends with ".", "?" or "!". A recorded value can carry its own ending, and
 * adding ours would show "..". Only what we add is decided here; the recorded value is never changed.
 */
export function closed(text: string): string {
  return /[.?!]$/.test(text) ? text : `${text}.`;
}

/** The date part (first 10 characters) of a recorded date that may also hold a time, so a line shows a date and not a timestamp. */
export function dateOnly(value: unknown): string {
  return fitted(value).text.slice(0, 10);
}

/** Fills a wording with values, and adds the "shortened" note when any value was cut. */
function filled(wording: (value: (raw: unknown) => string) => string): string {
  let anyCut = false;
  const text = wording((raw) => {
    const piece = fitted(raw);
    anyCut ||= piece.cut;
    return piece.text;
  });
  return anyCut ? `${text}${SHORTENED_NOTE}` : text;
}

export const ESCALATION_WORDS: Record<string, string> = { elt: "ELT", board: "Board" };
export const OWNER_WORDS: Record<string, string> = { "primary-owner": "primary owner", secondary: "secondary owner", steward: "steward" };

export const TEMPLATES = {
  "KC-PERSON": (fullName: unknown, positionTitle: unknown, roles: string[]) =>
    filled((v) => `${closed(`${v(fullName)}${positionTitle ? `, ${v(positionTitle)}` : ""}`)} Roles: ${closed(roles.length > 0 ? roles.map(v).join(", ") : "none recorded")}`),
  "KC-OWNER": (internalName: unknown, assignmentType: string, stakeholder: unknown) =>
    filled((v) => closed(`${v(internalName)} is ${OWNER_WORDS[assignmentType] ?? assignmentType} for ${v(stakeholder)}`)),
  ISSUE: (title: unknown, issueType: unknown, stateOfPlay: unknown) => filled((v) => `${v(title)} (${v(issueType)}). State of play: ${closed(v(stateOfPlay))}`),
  RISK: (title: unknown, rating: unknown, escalatedTo: unknown) => {
    const level = typeof escalatedTo === "string" && escalatedTo !== "" ? `, escalated to ${ESCALATION_WORDS[escalatedTo] ?? escalatedTo}` : "";
    return filled((v) => `${closed(v(title))} ${closed(`Rating ${v(rating)} of 25${level}`)}`);
  },
  // The body is quoted whole, never cut: the line may be longer than a value is allowed to be.
  POSITION: (title: unknown, versionNumber: unknown, approvedOn: unknown, body: string) =>
    `${fitted(title).text}, version ${fitted(versionNumber).text}, approved ${dateOnly(approvedOn)}: “${body}”`,
  COMMITMENT: (title: unknown, owner: unknown, dueDate: unknown) => filled((v) => closed(`${v(title)}, owned by ${v(owner)}, due ${dateOnly(dueDate)}`)),
  INTERACTION: (date: string, type: unknown, subject: unknown, people: string[]) =>
    filled((v) => `${closed(`${date} · ${v(type)} · ${v(subject)}`)}${people.length > 0 ? ` People: ${closed(people.map(v).join(", "))}` : ""}`),
  "HISTORY-FIRST": (date: string, type: unknown, subject: unknown) => filled((v) => closed(`First contact in this period: ${date}, ${v(type)}: ${v(subject)}`)),
  "HISTORY-LATEST": (date: string, type: unknown, subject: unknown) => filled((v) => closed(`Latest contact: ${date}, ${v(type)}: ${v(subject)}`)),
  "HISTORY-COUNT": (count: number, type: unknown) => filled((v) => `${count} ${v(type)} interaction(s) in this period.`),
  "POINT-OVERDUE": (title: unknown, dueDate: unknown) => filled((v) => closed(`Overdue: ${v(title)}, due ${dateOnly(dueDate)}`)),
  "POINT-STATUS": (rating: string, assessedOn: unknown) => `Relationship status is ${rating === "at-risk" ? "At risk" : "Cooling"} (assessed ${dateOnly(assessedOn)}).`,
  "POINT-REVIEW": (title: unknown, nextReviewDate: unknown) => filled((v) => closed(`Position due for review: ${v(title)}, review date ${dateOnly(nextReviewDate)}`)),
} as const;
