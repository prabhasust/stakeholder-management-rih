// F-026 T009 (FR-018, FR-020): the 22 accountability cases' rows for the records seed (SYS-006): six issues, ten
// commitments and six risks, and the link and history rows that hang from them. They add no person row: the links point at
// the cast people and the placeholder people the seed already holds. Every value is invented; the same plan and users
// always give the same items.
import { readFileSync } from "node:fs";
import { makeHubRecordItem, type Placement } from "./hub-records";
import { layoutAccountability, type AccountabilityLayout, type LaidCase } from "./accountability-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PackItem, Sensitivity } from "./types";

const REMOVED_STATE = 1;

const placementOf = (scope: string, sensitivity: Sensitivity, responsiblePersonId: string, daysBeforeT: number): Placement =>
  ({ scope, sensitivity, responsiblePersonId, dateOffset: -daysBeforeT });

function issueItem(one: LaidCase): PackItem {
  return makeHubRecordItem("issue", one.number, {
    srih_title: one.title, srih_issuetype: one.issueType, srih_status: one.status,
    srih_stateofplay: "Synthetic state of play.", srih_description: `${one.title}. A synthetic accountability case.`,
    _srih_responsibleperson_value: one.ownerId,
  }, placementOf(one.scope, one.sensitivity, one.ownerId, one.dueSetOnDaysBeforeT), "sensitive");
}

function commitmentItem(one: LaidCase): PackItem {
  const item = makeHubRecordItem("commitment", one.number, {
    srih_title: one.title, srih_madeby: "client", srih_description: `${one.title}. A synthetic accountability case.`, srih_status: one.status,
    srih_duedate: one.dueDate, srih_duedatesetson: one.dueSetOn, _srih_responsibleperson_value: one.ownerId,
    ...(one.removal ? { srih_removal: one.removal } : {}),
    ...(one.closureNote ? { srih_closurenote: one.closureNote, _srih_closedby_value: one.closedById, srih_closedon: one.closedOn } : {}),
  }, placementOf(one.scope, one.sensitivity, one.ownerId, one.dueSetOnDaysBeforeT), "sensitive");
  if (one.removal) {
    item.mockSeedForm.statecode = REMOVED_STATE;
    item.realInterfaceForm.statecode = REMOVED_STATE;
  }
  return item;
}

function riskItem(one: LaidCase): PackItem {
  const item = makeHubRecordItem("risk", one.number, {
    srih_title: one.title, srih_description: `${one.title}. A synthetic accountability case.`, srih_actions: "Synthetic actions.",
    srih_likelihood: 2, srih_consequence: 2, srih_rating: 4, srih_status: one.status, srih_escalated: one.escalated,
    ...(one.escalated ? { srih_escalatedto: "elt", _srih_escalatedby_value: one.ownerId, srih_escalatedon: new Date(Date.UTC(2026, 10, 25)).toISOString() } : {}),
    _srih_responsibleperson_value: one.ownerId,
  }, placementOf(one.scope, one.sensitivity, one.ownerId, one.dueSetOnDaysBeforeT), "sensitive");
  if (one.removal === "archived") {
    item.mockSeedForm.statecode = REMOVED_STATE;
    item.realInterfaceForm.statecode = REMOVED_STATE;
  }
  return item;
}

/** The rows that hang from one case. A history row takes the commitment's own scope and level (RS-02). */
function childItems(one: LaidCase): PackItem[] {
  const history = one.history.map((entry) => makeHubRecordItem("commitment-history", entry.number, {
    _srih_commitment_value: one.id, srih_field: entry.field, srih_fromvalue: entry.fromValue, srih_tovalue: entry.toValue,
    srih_closurenote: entry.closureNote, _srih_actedby_value: entry.byId, srih_actedon: entry.on,
  }, placementOf(one.scope, one.sensitivity, one.ownerId, entry.daysBeforeT), "sensitive"));
  const links = one.links.map((link) => makeHubRecordItem("link", link.number, {
    _srih_person_value: link.personId, _srih_artefact_value: one.id, srih_linktype: "mentioned", _srih_role_value: link.roleId,
    srih_rolesource: "user", srih_linkdate: new Date(Date.UTC(2026, 11, 1 - link.daysBeforeT)).toISOString().slice(0, 10),
  }, placementOf(link.scope, link.sensitivity, one.ownerId, link.daysBeforeT), "general"));
  return [...history, ...links];
}

const itemOf = (one: LaidCase): PackItem => (one.type === "issue" ? issueItem(one) : one.type === "commitment" ? commitmentItem(one) : riskItem(one));

export function accountabilityItemsOf(layout: AccountabilityLayout): PackItem[] {
  return [...layout.cases.map(itemOf), ...layout.cases.flatMap(childItems)];
}

/** The seeded users of the generated pack, for a caller (a test) that has not just derived them. */
const generatedUsers = (): SeededHubUserEntry[] =>
  (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;

/** Every accountability item, in a fixed order. The generator passes the seeded users it has just derived. */
export function createAccountabilityItems(users: readonly SeededHubUserEntry[] = generatedUsers()): PackItem[] {
  return accountabilityItemsOf(layoutAccountability(users));
}
