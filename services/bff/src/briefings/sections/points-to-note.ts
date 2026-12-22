// F-030 (FR-007; data-model section 5): the "Points to note", from records. In this order: relationship status (a holder of the
// column profile only), overdue commitments, then positions due for review. The status is read only for a profile holder, so for
// anyone else no assessment is in the world and nothing here can hint at one. The rating is never sent anywhere (FR-015).
import type { StoredRecord } from "../../../../../connectors/record-store/port";
import type { BuiltLine } from "../pack-types";
import type { BriefingWorld } from "../subject-reads";
import { TEMPLATES } from "./line-templates";
import { approvedPositions, openCommitments } from "./linked-records";
import { byText, sourceOf } from "./sources";

/** The latest assessment of a stakeholder: the latest `assessedOn`, then the later `createdOn`, then the greater id. */
function latestAssessment(rows: readonly StoredRecord[]): StoredRecord | undefined {
  return [...rows].sort((first, second) =>
    byText(String(second.assessedOn), String(first.assessedOn)) || byText(String(second.createdOn ?? ""), String(first.createdOn ?? "")) || byText(second.id, first.id))[0];
}

function statusLines(world: BriefingWorld): BuiltLine[] {
  const stakeholders = world.ask.kind === "organisation" ? [world.subject] : world.people;
  return stakeholders.flatMap((stakeholder) => {
    const latest = latestAssessment(world.assessments.filter((row) => row.stakeholder === stakeholder.id));
    if (latest === undefined || (latest.statusRating !== "cooling" && latest.statusRating !== "at-risk")) return [];
    return [{
      templateId: "POINT-STATUS", text: TEMPLATES["POINT-STATUS"](String(latest.statusRating), String(latest.assessedOn ?? "").slice(0, 10)),
      sources: [sourceOf("assessment", latest)], pointKind: "relationship-status" as const,
    }];
  });
}

export function pointsToNoteLines(world: BriefingWorld): BuiltLine[] {
  if (world.ask.kind === "issue") return [];
  const today = world.ask.today;
  const overdue = openCommitments(world).filter(({ row }) => String(row.dueDate) < today).map(({ row }): BuiltLine => ({
    templateId: "POINT-OVERDUE", text: TEMPLATES["POINT-OVERDUE"](row.title, row.dueDate), sources: [sourceOf("commitment", row)], pointKind: "overdue-commitment",
  }));
  const reviewDue = approvedPositions(world).filter(({ position }) => String(position.nextReviewDate ?? "9999") < today).map(({ position }): BuiltLine => ({
    templateId: "POINT-REVIEW", text: TEMPLATES["POINT-REVIEW"](position.title, position.nextReviewDate), sources: [sourceOf("position", position)], pointKind: "position-review-due",
  }));
  return [...statusLines(world), ...overdue, ...reviewDue];
}
