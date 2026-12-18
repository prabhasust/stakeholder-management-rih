// The issue screens' addresses (F-022 UI-01, UI-02). Only a record id goes in an address; a typed keyword never does.
export const ISSUES_PATH = "/issues";
export const NEW_ISSUE_PATH = "/issues/new";

export const issuePathOf = (id: string) => `/issues/${id}`;
export const editIssuePathOf = (id: string) => `/issues/${id}/edit`;
/** A new issue started from a meeting: the issue form opens with the meeting's people already chosen (FR-008). */
export const newIssueFromInteractionPathOf = (interactionId: string) => `/issues/new?interaction=${encodeURIComponent(interactionId)}`;

const ISSUE_PATH = /^\/issues\/([0-9a-f-]{36})(\/edit)?$/i;

export type IssueAddress = { page: "list" } | { page: "new" } | { page: "issue"; id: string } | { page: "edit"; id: string };

/** Which issue screen an address shows, or undefined when there is none there (the shell's not found). */
export function issuePageOf(path: string): IssueAddress | undefined {
  if (path === ISSUES_PATH) return { page: "list" };
  if (path === NEW_ISSUE_PATH) return { page: "new" };
  const issue = ISSUE_PATH.exec(path);
  if (!issue) return undefined;
  return { page: issue[2] === undefined ? "issue" : "edit", id: issue[1] };
}
