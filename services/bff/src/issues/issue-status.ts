// F-022 T028 (FR-003; F-014 FR-003): the one definition of an open issue. Later features (F-014's register filter, F-026)
// import this function and never test the stored text themselves, so "open" cannot come to mean two things.
export type IssueStatus = "open" | "closed";

/** An issue is open when its stored status is `open`, and in no other case. A closed issue stays listed (FR-003). */
export const isOpenIssue = (status: unknown): boolean => status === "open";

/** The status a row shows. Anything stored that is not `closed` is read as open, so a bad value never hides an issue. */
export const issueStatusOf = (status: unknown): IssueStatus => (status === "closed" ? "closed" : "open");
