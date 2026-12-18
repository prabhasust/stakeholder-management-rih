// F-022 T030 (FR-002, FR-019, FR-033; data-model section 5.1): what linking a position to an issue does, by the position's state. A link
// to a position is not a row of its own: it sets the `proposedIssue` of the position's open Draft, which becomes the position's issue
// when the version is approved. So only a position with an open Draft the caller may change can be linked, and the others are
// refused with the reason that tells the caller what to do (start a new version, wait for the review, ask the owner).
// The order of checks is the contract's: sight (400, as a missing id), the role right (403), the open-version block, the state.
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, refusal } from "../../../../packages/access-model";
import { refuse } from "../access/access-logging-steps";
import { factsOf, storeTableOf } from "../access/record-facts";
import { refusedFor, targetNotFound, type IssueDoorOutcome } from "../api/issue-door-call";
import { problemOfWrite, refusedAndLogged } from "../api/register-write-doors";
import type { RegisterReader } from "../register/register-reads";

const POSITION_FIELDS = ["title", "status", "issue", "responsiblePerson", "approver", "scope", "sensitivity", "audience"];
const VERSION_FIELDS = ["position", "status", "authors", "audience", "proposedIssue"];

/** The one write that links the position: the open Draft's proposed issue. Absent when the Draft already proposes this issue. */
export type PositionLink = { write: ChangeSetWrite | undefined } | { outcome: IssueDoorOutcome };

/** The Draft of a position the caller may change, and the write that sets its proposed issue, or the reply that refuses the link. */
export async function positionLinkOf(reader: RegisterReader, operation: string, positionId: string, issueId: string, field: string): Promise<PositionLink> {
  const position = await reader.readOne("position", positionId, POSITION_FIELDS);
  if (!position.ok) return { outcome: problemOfWrite(reader, position.failure) };
  // A position the caller may not open, a never-approved one outside its audience included, is the same 400 as a missing id.
  if (position.value === undefined) return { outcome: targetNotFound(field) };
  const row: StoredRecord = position.value;
  const user = await reader.user();
  const mayChange = decideAction(user, "edit", factsOf("position", row));
  if (!mayChange.allowed) return { outcome: await refusedAndLogged(reader, operation, "edit", "position", mayChange, positionId) };
  if (row.status === "retired") return { outcome: refusedFor("retired") };

  const versions = await reader.listAll("position-version", { where: { position: positionId }, fields: VERSION_FIELDS });
  if (!versions.ok) return { outcome: problemOfWrite(reader, versions.failure) };
  const open = versions.value.rows.find((version) => version.status === "draft" || version.status === "in-review");
  if (open === undefined) return { outcome: await noOpenVersion(reader, operation, row) };
  if (open.status === "in-review") return { outcome: refusedFor("version_locked") };
  // An open Draft: its owner or one of its authors, who also hold the update right, may point it at an issue; any other member of
  // the audience (a named approver is not in a Draft's, but an author with no right is) is refused as a person without the right.
  const writer = row.responsiblePerson === user.hubUserId || (Array.isArray(open.authors) && open.authors.includes(user.hubUserId));
  if (!writer) return { outcome: await refusedAndLogged(reader, operation, "edit", "position", refusal("action_not_allowed"), positionId) };
  if (open.proposedIssue === issueId) return { write: undefined };
  return { write: { action: "update", table: "position-version", id: open.id, version: String(open.version), changes: { proposedIssue: issueId } } };
}

/**
 * No version the caller can see is open. A never-approved position then has only discarded versions, and an approved one may
 * still have an open version the caller may not see: that is a change in progress (FR-033), and says nothing more. Otherwise a
 * new version is needed first, and the issue is chosen there.
 */
async function noOpenVersion(reader: RegisterReader, operation: string, row: StoredRecord): Promise<IssueDoorOutcome> {
  if (row.status !== "approved") return refusedFor("new_version_needed");
  const state = await reader.openVersionState(row.id);
  if (state.status === "failure") return problemOfWrite(reader, state);
  if (state.value.open && !state.value.visibleToCaller) {
    const logged = await refuse(reader.request, operation, "edit", storeTableOf("position"), refusal("change_in_progress"), row.id);
    return logged.error.category === "log_unavailable" ? { kind: "problem", problem: { kind: "log_unavailable" } } : refusedFor("change_in_progress", state.value.canDiscardUnseen);
  }
  return refusedFor("new_version_needed");
}
