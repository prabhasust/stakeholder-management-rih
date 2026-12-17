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

function recordItems(layout: BriefingLayout): PackItem[] {
  const organisations = layout.organisations.map((one) => makeHubRecordItem("organisation", one.number, present({
    name: one.name, _parentaccountid_value: one.parentId, srih_organisationtype: "agency", srih_status: "active", srih_nextreviewdate: "2027-06-01", srih_source: "synthetic pack", srih_verified: true, ...responsible(one),
  }), placementOf(one), "general"));

  const persons = layout.persons.map((one) => makeHubRecordItem("person", one.number, present({
    firstname: one.given, lastname: one.family, fullname: one.name, _parentcustomerid_value: one.organisationId, jobtitle: one.title, emailaddress1: one.email,
    srih_persontype: "external", srih_personstatus: "active", srih_source: "synthetic pack", srih_verified: one.verified, ...responsible(one),
  }), placementOf(one), "general-personal"));

  const issues = layout.issues.map((one) => makeHubRecordItem("issue", one.number, {
    srih_title: one.title, srih_issuetype: one.issueType, srih_status: one.status, srih_stateofplay: one.stateOfPlay, srih_description: `A synthetic issue for the briefing cases: ${one.title}.`, ...responsible(one),
  }, placementOf(one), "sensitive"));

  const positions = layout.positions.flatMap((one) => [
    makeHubRecordItem("position", one.number, present({
      srih_title: one.title, srih_positiontype: "policy", srih_status: one.currentVersionId ? "approved" : "draft", srih_nextreviewdate: one.nextReviewDate,
      _srih_issue_value: one.issueId, _srih_currentapprovedversion_value: one.currentVersionId, ...responsible(one),
    }), placementOf(one), "general"),
    ...one.versions.map((version) => makeHubRecordItem("position-version", version.number, present({
      _srih_position_value: one.id, srih_versionnumber: version.versionNumber, srih_status: version.status, srih_locked: version.status === "approved" || version.status === "retired",
      srih_body: version.body, srih_approvedon: version.approvedOn,
    }), placementOf(version), "sensitive")),
  ]);

  const commitments = layout.commitments.map((one) => makeHubRecordItem("commitment", one.number, {
    srih_title: one.title, srih_madeby: "client", srih_description: `A synthetic commitment for the briefing cases: ${one.title}.`, srih_status: one.status,
    srih_duedate: one.dueDate, srih_duedatesetson: isoDate(momentOf(one.daysBeforeT, "09:00")), ...responsible(one),
  }, placementOf(one), "sensitive"));

  const risks = layout.risks.map((one) => makeHubRecordItem("risk", one.number, present({
    srih_title: one.title, srih_description: `A synthetic risk for the briefing cases: ${one.title}.`, srih_actions: "Synthetic mitigation.", srih_likelihood: one.likelihood, srih_consequence: one.consequence,
    srih_rating: one.rating, srih_status: one.status, srih_escalated: one.escalatedTo !== null, srih_escalatedto: one.escalatedTo,
    _srih_escalatedby_value: one.escalatedTo ? one.ownerId : null, srih_escalatedon: one.escalatedTo ? momentOf(30, "09:00") : null, ...responsible(one),
  }), placementOf(one), "sensitive"));

  const interactions = layout.interactions.map((one) => makeHubRecordItem("interaction", one.number, present({
    srih_subject: one.subject, srih_interactiontype: one.type, srih_occurredat: one.occurredAt, srih_sourcetype: "synthetic", srih_status: one.status, srih_summary: one.summary,
    srih_notes: one.notes, srih_stakeholderviews: one.stakeholderViews, ...responsible(one),
  }), placementOf(one), "sensitive"));

  const assessments = layout.assessments.map((one) => makeHubRecordItem("assessment", one.number, present({
    _srih_stakeholder_value: one.stakeholderId, srih_statusrating: one.status, srih_sentiment: "neutral", srih_power: 3, srih_proximity: 3, srih_interest: 3, srih_urgency: 3,
    srih_comment: one.comment, _srih_assessedby_value: one.ownerId, srih_assessedon: one.assessedOn,
  }), placementOf(one), "opinion"));

  const assignments = layout.assignments.map((one) => makeHubRecordItem("relationship-assignment", one.number, present({
    _srih_stakeholder_value: one.stakeholderId, _srih_internaluser_value: one.userId, srih_assignmenttype: one.type, srih_start: one.start, srih_end: one.end,
  }), placementOf(one), "general-personal"));

  const links = layout.links.map((one: LaidLink) => makeHubRecordItem("link", one.number, {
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
      // OPEN (PR feedback 3 pack note): the F-048 pack schema allows no offset above 0, but spec FR-030 / US2-s3 fixes "3 days after T"; the owner decides which gives way.
      rebasingRuleId: "rebasing-t", dateOffsetDays: -meeting.daysBeforeT, seedTargets: [CALENDAR_TARGET], permittedViewers: ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"],
    } satisfies PackItem;
  });
}

/** Every briefing item, in a fixed order: the records (organisations first, links last), then the four calendar events. */
export function briefingItemsOf(layout: BriefingLayout): PackItem[] {
  return [...recordItems(layout), ...meetingItems(layout)];
}

/** The items from the plan and the seeded users alone, for a caller (a test) that has no layout at hand. */
export function createBriefingItems(people: readonly RecordPerson[]): PackItem[] {
  return briefingItemsOf(layoutBriefing(people));
}
