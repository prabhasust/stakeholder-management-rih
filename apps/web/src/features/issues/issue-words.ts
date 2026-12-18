// F-022 (FR-001, FR-025, UI-01, UI-06): the plain words for an issue's type and state, shared by the issue screens and the
// issue rows on a person's and an organisation's page. The glossary calls it "issue"; the word "scope" never appears.
export type IssueTypeCode = "issue" | "opportunity" | "sensitivity" | "emerging-topic";

const TYPE_WORDS: Record<IssueTypeCode, string> = {
  issue: "Issue",
  opportunity: "Opportunity",
  sensitivity: "Sensitivity",
  "emerging-topic": "Emerging topic",
};

/** The words for a type; an unknown or masked type has none, and the caller shows nothing. */
export function issueTypeWords(type: string | null | undefined): string | undefined {
  return type !== null && type !== undefined && Object.hasOwn(TYPE_WORDS, type) ? TYPE_WORDS[type as IssueTypeCode] : undefined;
}
