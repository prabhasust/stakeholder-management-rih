// F-022: which function serves each issue operation. Kept apart from the doors so a write door can read the issue's page through the
// read door without the files importing each other. An operation with no door here answers "not built" (501), so a half-built
// feature never serves anything by accident.
import type { IssueDoor, IssueDoorCall, IssueDoorOutcome, IssueDoorServices, IssueOperation } from "./issue-door-call";
import { getIssueDoor, listIssuesDoor, prefillIssueFromInteractionDoor, searchIssuesDoor } from "./issue-doors";
import { createIssueDoor, linkToIssueDoor, updateIssueDoor } from "./issue-write-doors";

export const BUILT_ISSUE_DOORS: Partial<Record<IssueOperation, IssueDoor>> = {
  listIssues: listIssuesDoor,
  searchIssues: searchIssuesDoor,
  prefillIssueFromInteraction: prefillIssueFromInteractionDoor,
  getIssue: getIssueDoor,
  createIssue: createIssueDoor,
  updateIssue: updateIssueDoor,
  linkToIssue: linkToIssueDoor,
};

export function serveIssueDoor(services: IssueDoorServices, call: IssueDoorCall): Promise<IssueDoorOutcome> {
  const door = BUILT_ISSUE_DOORS[call.route.operation];
  return door === undefined ? Promise.resolve({ kind: "not_built" }) : door(services, call);
}
