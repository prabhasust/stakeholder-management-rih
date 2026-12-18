// F-025 T025 (FR-025, FR-028): the relationship rows for the records seed (SYS-006): the 594 new assessments, the owner
// assignments (a steward among them) and the interactions and links the stale cases need. Every value is invented; the
// same plan, seeded users and earlier rows always give the same items.
import { readFileSync } from "node:fs";
import { makeHubRecordItem, referenceRowPlacement, type Placement, type RecordPerson } from "./hub-records";
import { layoutRelationships, type LaidAssessment, type LaidAssignment, type LaidInteraction, type RelationshipLayout, type SeedRow } from "./relationship-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PackItem } from "./types";

const isoDate = (isoDateTime: string) => isoDateTime.slice(0, 10);

function assessmentItem(assessment: LaidAssessment): PackItem {
  const placement: Placement = { scope: assessment.scope, sensitivity: assessment.sensitivity, responsiblePersonId: assessment.assessedById, dateOffset: -assessment.daysBeforeT };
  // The priority score is never written (research R-04), and an empty sentiment or comment is left out, not stored as null.
  return makeHubRecordItem("assessment", assessment.number, {
    _srih_stakeholder_value: assessment.stakeholderId, srih_statusrating: assessment.status,
    ...(assessment.sentiment === null ? {} : { srih_sentiment: assessment.sentiment }),
    srih_power: assessment.power, srih_proximity: assessment.proximity, srih_interest: assessment.interest, srih_urgency: assessment.urgency,
    ...(assessment.comment === null ? {} : { srih_comment: assessment.comment }),
    _srih_assessedby_value: assessment.assessedById, srih_assessedon: assessment.assessedOn,
  }, placement, "opinion");
}

function interactionItems(interaction: LaidInteraction): PackItem[] {
  const placement: Placement = { scope: interaction.scope, sensitivity: interaction.sensitivity, responsiblePersonId: interaction.responsibleId, dateOffset: -interaction.daysBeforeT };
  return [
    makeHubRecordItem("interaction", interaction.number, {
      srih_subject: interaction.subject, srih_interactiontype: "meeting", srih_occurredat: interaction.occurredAt, srih_sourcetype: "synthetic",
      srih_status: interaction.status, srih_summary: `${interaction.subject}. Synthetic relationship case.`, _srih_responsibleperson_value: interaction.responsibleId,
    }, placement, "sensitive"),
    makeHubRecordItem("link", interaction.linkNumber, {
      _srih_person_value: interaction.personId, _srih_artefact_value: interaction.id, srih_linktype: "attendee", _srih_role_value: interaction.roleId,
      srih_rolesource: "user", srih_linkdate: isoDate(interaction.occurredAt),
    }, placement, "general"),
    // One internal person and one external person on each interaction (FS-DM-02, as hub-records.ts does).
    makeHubRecordItem("link", interaction.internalLinkNumber, {
      _srih_person_value: interaction.internalPersonId, _srih_artefact_value: interaction.id, srih_linktype: "attendee", _srih_role_value: interaction.internalRoleId,
      srih_rolesource: "user", srih_linkdate: isoDate(interaction.occurredAt),
    }, placement, "general"),
  ];
}

function assignmentItem(assignment: LaidAssignment): PackItem {
  const placement: Placement = { scope: assignment.scope, sensitivity: assignment.sensitivity, responsiblePersonId: assignment.userId, dateOffset: -assignment.startDaysBeforeT };
  const day = (daysBeforeT: number) => new Date(Date.UTC(2026, 11, 1 - daysBeforeT)).toISOString().slice(0, 10);
  return makeHubRecordItem("relationship-assignment", assignment.number, {
    _srih_stakeholder_value: assignment.stakeholderId, _srih_internaluser_value: assignment.userId, srih_assignmenttype: assignment.type, srih_start: day(assignment.startDaysBeforeT),
    ...(assignment.endDaysBeforeT === null ? {} : { srih_end: day(assignment.endDaysBeforeT) }),
  }, placement, "general-personal");
}

/** Rows 1 to 20 of the settings table belong to earlier features (hub-records.ts, framework, assistant, risks). */
const WEIGHTS_SETTING_NUMBER = 21;
const ATTENTION_STATUSES_SETTING_NUMBER = 22;

/**
 * The two settings F-025 adds, at the pack's defaults (data-model.md section 3): the default weights and the default
 * attention statuses of the plan. `stale.days` is an earlier row (60) and is reused. Without these rows the views fail
 * closed (`settingsReady: false`).
 */
function settingItems(layout: RelationshipLayout, people: readonly RecordPerson[]): PackItem[] {
  const defaultWeights = layout.plan.weightConfigurations.find((configuration) => configuration.configurationId === "default")!.weights;
  const defaultStatuses = layout.plan.thresholdConfigurations.find((configuration) => configuration.configurationId === "default")!.statuses;
  const settings: Array<[number, string, unknown, string]> = [
    [WEIGHTS_SETTING_NUMBER, "relationships.priorityWeights", defaultWeights, "Weights of the four scores that order the priority list. Synthetic test data (F-025)."],
    [ATTENTION_STATUSES_SETTING_NUMBER, "relationships.attentionStatuses", { statuses: defaultStatuses }, "Relationship statuses that put a stakeholder on the needs-attention list. Synthetic test data (F-025)."],
  ];
  return settings.map(([number, key, value, description]) =>
    makeHubRecordItem("setting", number, { srih_key: key, srih_value: JSON.stringify(value), srih_description: description }, referenceRowPlacement(people, number), "general"));
}

/** Every relationship item, in a fixed order: the two settings, assessments, then assignments, then interactions with their links. */
export function relationshipItemsOf(layout: RelationshipLayout, people: readonly RecordPerson[]): PackItem[] {
  return [
    ...settingItems(layout, people), ...layout.assessments.map(assessmentItem), ...layout.assignments.map(assignmentItem), ...layout.interactions.flatMap(interactionItems),
  ];
}

const generatedUsers = (): SeededHubUserEntry[] =>
  (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;

/** The rows of the generated records seed that are not F-025's, for a caller (a test) that has not just derived them. */
export function generatedEarlierRows(): SeedRow[] {
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: SeedRow[] };
  // F-030's rows (numbered from 30001) come after F-025's in the pack, so the layout never saw them when it was built.
  const isBriefingRow = (itemId: string) => /^PACK-[A-Z]+-3\d{4}$/.test(itemId);
  // F-031's PACK-DQ rows come after F-025's step in the generator, so they are not rows it laid the assessments over (pack 2.32.0).
  return seed.records.filter((record) => !record.itemId.startsWith("FAULT-") && !record.itemId.startsWith("PACK-DQ-") && !isRelationshipRow(record) && !isBriefingRow(record.itemId));
}

/**
 * F-025's rows: assessments and assignments from 8001, interactions from 9501 and links from 9601 (relationship-layout.ts).
 * F-021's commitment links hold 9501 to 9599, so a link from 9501 is not F-025's.
 */
export const isRelationshipRow = (row: Pick<SeedRow, "itemId">): boolean => /^PACK-(ASM|ASG)-8\d{3}$/.test(row.itemId)
  || /^PACK-INT-95\d{2}$/.test(row.itemId) || /^PACK-LNK-96\d{2}$/.test(row.itemId);

/** Every relationship item. The generator passes the seeded users and rows it has just derived; a test may pass neither. */
export function createRelationshipItems(users: readonly SeededHubUserEntry[] = generatedUsers(), earlierRows: readonly SeedRow[] = generatedEarlierRows()): PackItem[] {
  return relationshipItemsOf(layoutRelationships(users, earlierRows), users);
}
