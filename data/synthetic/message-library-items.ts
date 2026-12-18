// F-022 T022 (FR-030, FR-031): the rows of the issues and positions cases for the records seed (SYS-006): issues, the
// interactions they are raised from, the issue-interaction relations, positions, their versions and the person links.
// Every value is invented; the same plan and seeded users always give the same items. The rows are in the shape of the
// record-store contract, as hub-records.ts makes them.
import { dateOfOffset, type LaidIssue, type LaidLink, type LaidPosition, type LaidVersion, type MessageLibraryLayout } from "./message-library-layout";
import { hubDaysBeforeT, makeHubRecordItem, type Placement } from "./hub-records";
import type { PackItem, Sensitivity } from "./types";

const asPlacement = (record: { scope: string; sensitivity: Sensitivity }, responsiblePersonId: string, daysBeforeT: number): Placement =>
  ({ scope: record.scope, sensitivity: record.sensitivity, responsiblePersonId, dateOffset: -daysBeforeT });

/** A date-time column, left out when the plan gives no date. */
const dated = (column: string, daysBeforeT: number | null): Record<string, string> =>
  (daysBeforeT === null ? {} : { [column]: hubDaysBeforeT(daysBeforeT) });

function linkItem(link: LaidLink, artefactId: string, ownerId: string, linkType: "attendee" | "mentioned", daysBeforeT: number): PackItem {
  return makeHubRecordItem("link", link.number, {
    _srih_person_value: link.personId, _srih_artefact_value: artefactId, srih_linktype: linkType, _srih_role_value: link.roleId,
    srih_rolesource: "user", srih_linkdate: dateOfOffset(daysBeforeT),
  }, asPlacement(link, ownerId, daysBeforeT), "general");
}

function issueItems(issue: LaidIssue): PackItem[] {
  const row = makeHubRecordItem("issue", issue.number, {
    srih_title: issue.title, srih_issuetype: issue.issueType, srih_status: issue.status, srih_stateofplay: issue.stateOfPlay,
    srih_description: `A synthetic issue for the message library: ${issue.title}.`, _srih_responsibleperson_value: issue.ownerId,
  }, asPlacement(issue, issue.ownerId, issue.number % 7 + 2), "sensitive");
  const relations = issue.relations.map((relation) => makeHubRecordItem("issue-interaction", relation.number, {
    _srih_issue_value: relation.issueId, _srih_interaction_value: relation.interactionId,
  }, asPlacement(relation, issue.ownerId, 5), "general"));
  return [row, ...relations, ...issue.links.map((link) => linkItem(link, issue.id, issue.ownerId, "mentioned", 14))];
}

function versionItem(position: LaidPosition, version: LaidVersion): PackItem {
  return makeHubRecordItem("position-version", version.rowNumber, {
    _srih_position_value: position.id, srih_versionnumber: version.number, srih_body: version.body, srih_proposedtitle: version.title,
    srih_proposedtype: version.type, ...(version.issueId ? { _srih_proposedissue_value: version.issueId } : {}),
    srih_status: version.status, srih_locked: version.locked, srih_authors: version.authorIds, srih_audience: version.audience,
    srih_submissionnumber: version.submissionNumber,
    ...(version.submittedById ? { _srih_submittedby_value: version.submittedById } : {}), ...dated("srih_submittedon", version.submittedDaysBeforeT),
    ...(version.fingerprint ? { srih_submittedfingerprint: version.fingerprint } : {}),
    ...(version.approvedById ? { _srih_approvedby_value: version.approvedById } : {}), ...dated("srih_approvedon", version.approvedDaysBeforeT),
    ...(version.returnComment ? { srih_returncomment: version.returnComment, srih_returnkind: "approver-return" } : {}),
    ...(version.returnedById ? { _srih_returnedby_value: version.returnedById } : {}), ...dated("srih_returnedon", version.returnedDaysBeforeT),
    ...(version.discardedById ? { _srih_discardedby_value: version.discardedById } : {}), ...dated("srih_discardedon", version.discardedDaysBeforeT),
  }, asPlacement(position, position.ownerId, version.approvedDaysBeforeT ?? version.submittedDaysBeforeT ?? 3), "sensitive");
}

function positionItems(position: LaidPosition): PackItem[] {
  const row = makeHubRecordItem("position", position.number, {
    srih_title: position.title, srih_positiontype: position.positionType, srih_status: position.status, srih_audience: position.audience,
    ...(position.issueId ? { _srih_issue_value: position.issueId } : {}),
    ...(position.approverId ? { _srih_approver_value: position.approverId } : {}),
    ...(position.currentVersionId ? { _srih_currentapprovedversion_value: position.currentVersionId } : {}),
    ...(position.nextReviewDaysFromT === null ? {} : { srih_nextreviewdate: dateOfOffset(-position.nextReviewDaysFromT) }),
    ...(position.retiredById ? { _srih_retiredby_value: position.retiredById } : {}), ...dated("srih_retiredon", position.retiredDaysBeforeT),
    _srih_responsibleperson_value: position.ownerId,
  }, asPlacement(position, position.ownerId, position.number % 5 + 2), "general");
  return [row, ...position.versions.map((version) => versionItem(position, version)),
    ...position.links.map((link) => linkItem(link, position.id, position.ownerId, "mentioned", 14))];
}

function interactionItems(layout: MessageLibraryLayout): PackItem[] {
  return layout.interactions.flatMap((interaction) => [
    makeHubRecordItem("interaction", interaction.number, {
      srih_subject: interaction.subject, srih_interactiontype: "meeting", srih_occurredat: hubDaysBeforeT(interaction.daysBeforeT),
      srih_sourcetype: "synthetic", srih_status: "confirmed", srih_summary: `A synthetic meeting: ${interaction.subject}.`,
      srih_notes: "Synthetic private note.", srih_sentiment: "neutral", _srih_responsibleperson_value: interaction.ownerId,
    }, asPlacement(interaction, interaction.ownerId, interaction.daysBeforeT), "sensitive"),
    ...interaction.links.map((link) => linkItem(link, interaction.id, interaction.ownerId, "attendee", interaction.daysBeforeT)),
  ]);
}

/** Every item of F-022's cases, in a fixed order: interactions, issues, then positions. */
export function messageLibraryItemsOf(layout: MessageLibraryLayout): PackItem[] {
  return [...interactionItems(layout), ...layout.issues.flatMap(issueItems), ...layout.positions.flatMap(positionItems)];
}
