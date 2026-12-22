// F-030 (data-model sections 3 and 4): the four sections that list records a person is linked to: current issues, risks, approved
// positions and open commitments. Each takes only records the user may open (they are in the world or they are not) and builds its
// lines in the section's cut order, so a cap always cuts the same end of the list.
import type { StoredRecord } from "../../../../../connectors/record-store/port";
import { dueState } from "../../../../../packages/commitment-rules";
import type { BuiltLine } from "../pack-types";
import type { BriefingWorld } from "../subject-reads";
import { TEMPLATES } from "./line-templates";
import { byText, byTitleThenId, isClosed, isPersonPack, linkedTo, sourceOf } from "./sources";

const withTitle = <T extends { row: StoredRecord }>(items: T[]): T[] => items.sort((first, second) => byTitleThenId(first.row, second.row));

export function currentIssueLines(world: BriefingWorld): BuiltLine[] {
  // An issue pack is about the issue itself; it has no person to follow links from.
  const issues = isPersonPack(world) ? linkedTo(world, "issue") : world.ask.kind === "issue" ? [{ row: world.subject, link: undefined }] : [];
  return withTitle(issues.filter(({ row }) => !isClosed(row))).map(({ row, link }) => ({
    templateId: "ISSUE", text: TEMPLATES.ISSUE(row.title, row.issueType, row.stateOfPlay), sources: [sourceOf("issue", row), ...(link ? [sourceOf("link", link)] : [])],
  }));
}

export function riskLines(world: BriefingWorld): BuiltLine[] {
  if (!isPersonPack(world)) return [];
  return withTitle(linkedTo(world, "risk").filter(({ row }) => !isClosed(row))).map(({ row, link }) => ({
    templateId: "RISK", text: TEMPLATES.RISK(row.title, row.rating, row.escalatedTo), sources: [sourceOf("risk", row), sourceOf("link", link)],
  }));
}

/** The positions that have a current approved version the user may open. A position with none is not in the pack. */
export function approvedPositions(world: BriefingWorld): Array<{ position: StoredRecord; version: StoredRecord; link?: StoredRecord }> {
  const candidates: Array<{ row: StoredRecord; link?: StoredRecord }> = isPersonPack(world)
    ? linkedTo(world, "position")
    : world.ask.kind === "issue" ? world.positionsOfIssue.map((row) => ({ row })) : [];
  return withTitle(candidates).flatMap(({ row, link }) => {
    const version = world.versions.get(String(row.currentApprovedVersion ?? ""));
    return version === undefined ? [] : [{ position: row, version, link }];
  });
}

export function approvedPositionLines(world: BriefingWorld): BuiltLine[] {
  return approvedPositions(world).map(({ position, version, link }) => ({
    templateId: "POSITION",
    text: TEMPLATES.POSITION(position.title, version.versionNumber, version.approvedOn, String(version.body ?? "")),
    sources: [sourceOf("position", position), sourceOf("position-version", version), ...(link ? [sourceOf("link", link)] : [])],
  }));
}

const isOpenCommitment = (row: StoredRecord) => row.status !== "done" && row.status !== "cancelled";
const isOverdue = (row: StoredRecord, today: string) => dueState({ dueDate: String(row.dueDate), status: row.status as "open" | "in-progress" | "done" | "cancelled" }, today) === "overdue";

/** The open commitments, overdue first and then the earliest due date; the same order is the cut order. */
export function openCommitments(world: BriefingWorld): Array<{ row: StoredRecord; link: StoredRecord }> {
  if (!isPersonPack(world)) return [];
  const today = world.ask.today;
  return linkedTo(world, "commitment").filter(({ row }) => isOpenCommitment(row)).sort((first, second) =>
    Number(isOverdue(second.row, today)) - Number(isOverdue(first.row, today)) || byText(String(first.row.dueDate), String(second.row.dueDate)) || byText(first.row.id, second.row.id));
}

export function openCommitmentLines(world: BriefingWorld): BuiltLine[] {
  return openCommitments(world).map(({ row, link }) => {
    const owner = world.ownerName(String(row.responsiblePerson ?? ""));
    return {
      templateId: "COMMITMENT", text: TEMPLATES.COMMITMENT(row.title, owner, row.dueDate), sources: [sourceOf("commitment", row), sourceOf("link", link)],
      table: { title: String(row.title ?? ""), owner, dueDate: String(row.dueDate), overdue: isOverdue(row, world.ask.today) },
    };
  });
}
