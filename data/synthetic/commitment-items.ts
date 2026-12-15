// F-021 T024 (FR-032, FR-036): the commitment cases' rows for the records seed (SYS-006): the 64 new commitments and the
// history and link rows that hang from them. They add no person row (DEC-F014-15): consulted and informed name the two
// internal people the seed already holds. Every value is invented; the same plan, users and pack always give the same items.
import { readFileSync } from "node:fs";
import { makeHubRecordItem, type Placement } from "./hub-records";
import { layoutCommitments, type CommitmentLayout, type LaidCommitment, type PackInteractionFacts } from "./commitment-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PackItem, Sensitivity } from "./types";

const REMOVED_STATE = 1;
/** Seed columns that name the people a commitment's consulted and informed relationships hold; the store attaches them. */
export const CONSULTED_MARKER = "@srih.consulted";
export const INFORMED_MARKER = "@srih.informed";

const placementOf = (scope: string, sensitivity: Sensitivity, responsiblePersonId: string, daysBeforeT: number): Placement =>
  ({ scope, sensitivity, responsiblePersonId, dateOffset: -daysBeforeT });

function commitmentItem(layout: CommitmentLayout, one: LaidCommitment): PackItem {
  const personOf = (hubUserId: string) => layout.internalPeople.find((person) => person.hubUserId === hubUserId)!.id;
  const item = makeHubRecordItem("commitment", one.number, {
    srih_title: one.title, srih_madeby: one.madeBy, srih_description: one.description, srih_status: one.status,
    srih_duedate: one.dueDate, srih_duedatesetson: one.dueSetOn, _srih_responsibleperson_value: one.ownerId,
    ...(one.sourceInteractionId ? { _srih_sourceinteraction_value: one.sourceInteractionId } : {}),
    ...(one.removal ? { srih_removal: one.removal } : {}),
    ...(one.closureNote ? { srih_closurenote: one.closureNote, _srih_closedby_value: one.closedById, srih_closedon: one.closedOn } : {}),
    ...(one.consultedIds.length > 0 ? { [CONSULTED_MARKER]: one.consultedIds.map(personOf) } : {}),
    ...(one.informedIds.length > 0 ? { [INFORMED_MARKER]: one.informedIds.map(personOf) } : {}),
  }, placementOf(one.scope, one.sensitivity, one.ownerId, one.dueSetOnDaysBeforeT), "sensitive");
  if (one.removal) {
    item.mockSeedForm.statecode = REMOVED_STATE;
    item.realInterfaceForm.statecode = REMOVED_STATE;
  }
  return item;
}

/** The rows that hang from one commitment. A history row takes the commitment's own scope and level (RS-02). */
function childItems(one: LaidCommitment): PackItem[] {
  const asTheCommitment = (daysBeforeT: number) => placementOf(one.scope, one.sensitivity, one.ownerId, daysBeforeT);
  const history = one.history.map((entry) => makeHubRecordItem("commitment-history", entry.number, {
    _srih_commitment_value: one.id, srih_field: entry.field, srih_fromvalue: entry.fromValue, srih_tovalue: entry.toValue,
    ...(entry.closureNote === null ? {} : { srih_closurenote: entry.closureNote }),
    _srih_actedby_value: entry.byId, srih_actedon: entry.on,
  }, asTheCommitment(entry.daysBeforeT), "sensitive"));
  const links = one.links.map((link) => makeHubRecordItem("link", link.number, {
    _srih_person_value: link.personId, _srih_artefact_value: one.id, srih_linktype: "mentioned", _srih_role_value: link.roleId,
    srih_rolesource: "user", srih_linkdate: new Date(Date.UTC(2026, 11, 1 - link.daysBeforeT)).toISOString().slice(0, 10),
  }, placementOf(link.scope, link.sensitivity, one.ownerId, link.daysBeforeT), "general"));
  return [...history, ...links];
}

export function commitmentItemsOf(layout: CommitmentLayout): PackItem[] {
  return [...layout.commitments.map((one) => commitmentItem(layout, one)), ...layout.commitments.flatMap(childItems)];
}

/** The seeded users of the generated pack, for a caller (a test) that has not just derived them. */
const generatedUsers = (): SeededHubUserEntry[] =>
  (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;

/** Every commitment case item, in a fixed order. The generator passes the seeded users and interactions it has just built. */
export function createCommitmentItems(users: readonly SeededHubUserEntry[] = generatedUsers(), interactions?: readonly PackInteractionFacts[]): PackItem[] {
  return commitmentItemsOf(layoutCommitments(users, undefined, interactions));
}
