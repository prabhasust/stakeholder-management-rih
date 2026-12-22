// F-030 T010 (FR-029, FR-030; CR-F030-09): the briefing rows for the records seed (SYS-006) and the four calendar events for the
// calendar seed (SYS-021). Every value is invented; the same layout always gives the same items. A row takes the scope and
// sensitivity the layout gives it, and a date is an offset from T. Nothing here is written by hand into a seed: the plan
// file is resolved by briefing-layout.ts and this file turns it into pack items, which the seed derivation turns into rows.
import { readFileSync } from "node:fs";
import { calendarForm } from "./calendar-forms";
import { layoutBriefing, momentOf, type BriefingLayout, type LaidLink, type Placed } from "./briefing-layout";
import { makeHubRecordItem, type Placement, type RecordPerson } from "./hub-records";
import { CALENDAR_TARGET } from "./outlook-seed-common";
import { addSimulatedMarking } from "./simulated-markings";
import type { PackItem, Sensitivity } from "./types";

/** A column with no value is left out of the row, not stored as null (as the other record items do). */
const present = (columns: Record<string, unknown>): Record<string, unknown> => Object.fromEntries(Object.entries(columns).filter(([, value]) => value !== null && value !== undefined));
const placementOf = (one: Placed & { daysBeforeT: number }): Placement => ({ scope: one.scope, sensitivity: one.sensitivity as Sensitivity, responsiblePersonId: one.ownerId, dateOffset: -one.daysBeforeT });
const responsible = (one: Placed) => ({ _srih_responsibleperson_value: one.ownerId });

/** F-030's rows: `PACK-XXX-3nnnn`, and the calendar events `BRF-CAL-nn`. No earlier feature numbers a row from 30001 (F-034 goes to 20015). */
export const isBriefingRow = (row: { itemId: string }): boolean => /^PACK-[A-Z]+-3\d{4}$/.test(row.itemId) || /^BRF-CAL-\d{2}(-U\d{3})?$/.test(row.itemId);

/** Which rows `recordItems` makes: those of the shared pack, or the volume rows (the very long subject's) that only the volume runs load. */
type RowSet = "shared" | "volume";

function recordItems(layout: BriefingLayout, rowSet: RowSet): PackItem[] {
  const wantsVolume = rowSet === "volume";
  // A commitment, risk or interaction is a volume row when it is one of the long subject's; a link when its artefact is.
  const wanted = (artefactId: string): boolean => layout.volumeArtefactIds.has(artefactId) === wantsVolume;
  // Organisations, people, issues, positions, assessments and assignments are all in the shared pack.
  const sharedOnly = <Row>(rows: Row[]): Row[] => (wantsVolume ? [] : rows);
  const organisations = sharedOnly(layout.organisations).map((one) => makeHubRecordItem("organisation", one.number, present({
    name: one.name, _parentaccountid_value: one.parentId, srih_organisationtype: "agency", srih_status: "active", srih_nextreviewdate: "2027-06-01", srih_source: "synthetic pack", srih_verified: true, ...responsible(one),
  }), placementOf(one), "general"));

  const persons = sharedOnly(layout.persons).map((one) => makeHubRecordItem("person", one.number, present({
    firstname: one.given, lastname: one.family, fullname: one.name, _parentcustomerid_value: one.organisationId, jobtitle: one.title, emailaddress1: one.email,
    srih_persontype: "external", srih_personstatus: "active", srih_source: "synthetic pack", srih_verified: one.verified, ...responsible(one),
  }), placementOf(one), "general-personal"));

  const issues = sharedOnly(layout.issues).map((one) => makeHubRecordItem("issue", one.number, {
    srih_title: one.title, srih_issuetype: one.issueType, srih_status: one.status, srih_stateofplay: one.stateOfPlay, srih_description: `A synthetic issue for the briefing cases: ${one.title}.`, ...responsible(one),
  }, placementOf(one), "sensitive"));

  const positions = sharedOnly(layout.positions).flatMap((one) => [
    makeHubRecordItem("position", one.number, present({
      srih_title: one.title, srih_positiontype: "position-statement",srih_status: one.currentVersionId ? "approved" : "never-approved", srih_nextreviewdate: one.nextReviewDate,
      _srih_issue_value: one.issueId, _srih_currentapprovedversion_value: one.currentVersionId, ...responsible(one),
      // F-022's audience rule: a never-approved position is seen only by the users it names, and one with no audience is seen by nobody. Naming the
      // network engager keeps it visible to one seeded user and hidden from the rest (access-plants), as every earlier position is.
      ...(one.currentVersionId ? {} : { srih_audience: [layout.userIds["fiona-network-engager"]] }),
    }), placementOf(one), "general"),
    ...one.versions.map((version) => makeHubRecordItem("position-version", version.number, present({
      _srih_position_value: one.id, srih_versionnumber: version.versionNumber,
      // The store's version states are draft, in-review, approved and discarded (record-store-webapi.openapi.yaml); it has no "retired" version, and
      // a row with one is refused as bad_data, which made every position list 503. The plan's "retired" version (FS-POS-06) is stored as discarded.
      srih_status: version.status === "retired" ? "discarded" : version.status, srih_locked: version.status === "approved" || version.status === "retired",
      srih_body: version.body, srih_approvedon: version.approvedOn,
    }), placementOf(version), "sensitive")),
  ]);

  const commitments = layout.commitments.filter((one) => wanted(one.id)).map((one) => makeHubRecordItem("commitment", one.number, {
    srih_title: one.title, srih_madeby: "client", srih_description: `A synthetic commitment for the briefing cases: ${one.title}.`, srih_status: one.status,
    srih_duedate: one.dueDate, srih_duedatesetson: isoDate(momentOf(one.daysBeforeT, "09:00")), ...responsible(one),
  }, placementOf(one), "sensitive"));

  const risks = layout.risks.filter((one) => wanted(one.id)).map((one) => makeHubRecordItem("risk", one.number, present({
    srih_title: one.title, srih_description: `A synthetic risk for the briefing cases: ${one.title}.`, srih_actions: "Synthetic mitigation.", srih_likelihood: one.likelihood, srih_consequence: one.consequence,
    srih_rating: one.rating, srih_status: one.status, srih_escalated: one.escalatedTo !== null, srih_escalatedto: one.escalatedTo,
    _srih_escalatedby_value: one.escalatedTo ? one.ownerId : null, srih_escalatedon: one.escalatedTo ? momentOf(31, "09:00") : null, /* not F-023's day (1 Nov), so "newest first" never has to break a tie within a day */ ...responsible(one),
  }), placementOf(one), "sensitive"));

  const interactions = layout.interactions.filter((one) => wanted(one.id)).map((one) => makeHubRecordItem("interaction", one.number, present({
    srih_subject: one.subject, srih_interactiontype: one.type, srih_occurredat: one.occurredAt, srih_sourcetype: "synthetic", srih_status: one.status, srih_summary: one.summary,
    srih_notes: one.notes, srih_stakeholderviews: one.stakeholderViews, ...responsible(one),
  }), placementOf(one), "sensitive"));

  const assessments = sharedOnly(layout.assessments).map((one) => makeHubRecordItem("assessment", one.number, present({
    _srih_stakeholder_value: one.stakeholderId, srih_statusrating: one.status, srih_sentiment: "neutral", srih_power: 3, srih_proximity: 3, srih_interest: 3, srih_urgency: 3,
    srih_comment: one.comment, _srih_assessedby_value: one.ownerId, srih_assessedon: one.assessedOn,
  }), placementOf(one), "opinion"));

  const assignments = sharedOnly(layout.assignments).map((one) => makeHubRecordItem("relationship-assignment", one.number, present({
    _srih_stakeholder_value: one.stakeholderId, _srih_internaluser_value: one.userId, srih_assignmenttype: one.type, srih_start: one.start, srih_end: one.end,
  }), placementOf(one), "general-personal"));

  const links = layout.links.filter((one) => wanted(one.artefactId)).map((one: LaidLink) => makeHubRecordItem("link", one.number, {
    _srih_person_value: one.personId, _srih_artefact_value: one.artefactId, srih_linktype: one.linkType, _srih_role_value: one.roleId, srih_rolesource: "user", srih_linkdate: one.date,
  }, placementOf(one), "general"));

  return [...organisations, ...persons, ...issues, ...positions, ...commitments, ...risks, ...interactions, ...assessments, ...assignments, ...links];
}

const isoDate = (isoDateTime: string) => isoDateTime.slice(0, 10);

/** One calendar event as a pack item routed to the calendar seed (as capture-outlook-items.ts makes a planned meeting). */
function meetingItems(layout: BriefingLayout): PackItem[] {
  const directoryMail = (JSON.parse(readFileSync("data/synthetic/config/capture-plan.json", "utf8")) as { directoryMail: Record<string, string> }).directoryMail;
  return layout.meetings.map((meeting) => {
    const addresses = { [meeting.organiserCast]: directoryMail[meeting.organiserCast], ...Object.fromEntries(meeting.attendees.map((attendee) => [attendee.cast, attendee.address])) };
    const form = addSimulatedMarking("meeting", calendarForm(meeting.subject, meeting.organiserCast, meeting.attendees.map((attendee) => attendee.cast), `A synthetic meeting for the briefing cases: ${meeting.subject}.`, { addresses }));
    return {
      itemId: meeting.itemId, kind: "meeting", scope: "network", sensitivity: "general", dataClass: "general", realInterfaceForm: form, mockSeedForm: form, simulatedMarking: true, sentiment: null,
      // `daysBeforeT` is negative for a meeting after T; the seed's day offset runs the other way (as `placementOf` does for records).
      // DEC-F030-LOCAL-PACK: F-048's schema allows a meeting (a calendar event) after T, so FR-030's "3 days after T" stands (CR-F048-CAL).
      rebasingRuleId: "rebasing-t", dateOffsetDays: -meeting.daysBeforeT, seedTargets: [CALENDAR_TARGET], permittedViewers: ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"],
    } satisfies PackItem;
  });
}

/** Every briefing item of the shared pack, in a fixed order: the records (organisations first, links last), then the four calendar events. The volume rows are not here. */
export function briefingItemsOf(layout: BriefingLayout): PackItem[] {
  return [...recordItems(layout, "shared"), ...meetingItems(layout)];
}

/**
 * The very long subject's rows (400 interactions, 200 commitments, 200 risks and the 800 links that tie them to the person), in the order the layout
 * numbers them. They are not in the shared pack, so no earlier sweep reads them; only the FR-030 volume runs add them (DEC-F030-COORD-SWEEP).
 */
export function briefingVolumeItemsOf(layout: BriefingLayout): PackItem[] {
  return recordItems(layout, "volume");
}

/** The items from the plan and the seeded users alone, for a caller (a test) that has no layout at hand. */
export function createBriefingItems(people: readonly RecordPerson[]): PackItem[] {
  return briefingItemsOf(layoutBriefing(people));
}
