// An issue's status as an icon and a word together (F-022 FR-025, NFR-UX-04): "Open" is steady, "Closed" is in words with its own icon.
import { StatusPill } from "../../shared/components/StatusPill";
import { ISSUE_WORDS } from "../message-library/library-messages";
import type { IssueStatus } from "./issues-types";

export function IssueStatusMark({ status }: { status: IssueStatus }) {
  return (
    <span data-testid="issue-status">
      <StatusPill tone={status === "open" ? "good" : "steady"} word={status === "open" ? ISSUE_WORDS.open : ISSUE_WORDS.closed} />
    </span>
  );
}
