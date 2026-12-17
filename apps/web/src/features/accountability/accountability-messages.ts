// F-026 T033 (FR-013, FR-014, FR-015, FR-016, NFR-UX-09; contracts/accountability-screens-ui.md UI-03, UI-04, UI-07;
// DEC-F026-05): the words of the accountability screens. The busy, error and retry words are F-013's
// (shared/records/problem-messages.ts), so the hub speaks alike everywhere. No message holds a number of a person, and
// the word "scope" is never used (FS 9.6).

export const ACCOUNTABILITY_WORDS = {
  description: "Who owns which open issues, commitments and risks.",
  noMatch: "No issues, commitments or risks match these filters.",
  clearFilters: "Clear filters",
  cutShort: "This list may not show everything: there were too many items to read. Add a filter to narrow it.",
  closedNotIncluded: "Closed items are not included.",
  includeClosed: "Include closed items",
  cancelledNote: "Cancelled commitments are not on the board. Include closed items and use the list to see them.",
  noDueDate: "No due date",
  noOwner: "No owner",
  continued: "(continued)",
  otherItems: "Other items",
  showAsTable: "Show as table",
} as const;

/** The list's total in words: "1 item", "12 items" (FR-014). */
export function totalWords(total: number): string {
  return total === 1 ? "1 item" : `${total} items`;
}

/** How many filters were left out, without naming them (FR-006). */
export function droppedFilterWords(count: number): string {
  return count === 1 ? "One filter could not be applied, so it was left out." : `${count} filters could not be applied, so they were left out.`;
}

/** The status filter in words, as the applied-filter line shows it (UI-03). */
export const STATUS_FILTER_WORDS = {
  "all-open": "All open items",
  open: "Open column",
  "in-progress": "In progress",
  overdue: "Overdue",
  "due-soon": "Due soon",
  closed: "Closed items",
  all: "Open and closed items",
} as const;
