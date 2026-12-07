// F-023 T017 (FR-026, FR-028): the risk register's rows for the records seed (SYS-006): the categories, the three
// risk settings, the 41 new risks and the history, event, link and relation rows that hang from them. Every value is
// invented; the same plan and seeded users always give the same items.
import { readFileSync } from "node:fs";
import { makeHubRecordItem, referenceRowPlacement, type Placement, type RecordPerson } from "./hub-records";
import { layoutRisks, type LaidRisk, type RiskLayout } from "./risk-layout";
import type { SeededHubUserEntry } from "./seeded-users";
import type { PackItem, Sensitivity } from "./types";

const ARCHIVED = 1;
/** Rows 1 to 17 of the settings table belong to earlier features. */
const MATRIX_SETTING_NUMBER = 18;

function settingItems(layout: RiskLayout, people: readonly RecordPerson[]): PackItem[] {
  const settings: Array<[string, unknown, string]> = [
    ["risks.matrix", layout.matrices.synthetic, "Risk matrix bands and cells. Synthetic test data (F-023)."],
    ["risks.escalationContacts.elt", { contacts: layout.contacts.elt }, "Who is told when a risk is escalated to ELT. Synthetic test data (F-023)."],
    ["risks.escalationContacts.board", { contacts: layout.contacts.board }, "Who is told when a risk is escalated to Board. Synthetic test data (F-023)."],
  ];
  return settings.map(([key, value, description], index) => {
    const number = MATRIX_SETTING_NUMBER + index;
    return makeHubRecordItem("setting", number, { srih_key: key, srih_value: JSON.stringify(value), srih_description: description },
      referenceRowPlacement(people, number), "general");
  });
}

function categoryItems(layout: RiskLayout, people: readonly RecordPerson[]): PackItem[] {
  return layout.categories.map((category, index) => makeHubRecordItem("category", category.number,
    { srih_name: category.name, srih_active: category.active, ...(category.parentId ? { _srih_parent_value: category.parentId } : {}) },
    referenceRowPlacement(people, index + 1), "general"));
}

const placementOf = (scope: string, sensitivity: Sensitivity, responsiblePersonId: string, daysBeforeT: number): Placement =>
  ({ scope, sensitivity, responsiblePersonId, dateOffset: -daysBeforeT });

function riskItem(risk: LaidRisk, daysBeforeT: number): PackItem {
  const item = makeHubRecordItem("risk", risk.number, {
    srih_title: risk.title, _srih_category_value: risk.categoryId, srih_description: risk.description, srih_actions: risk.actions,
    srih_likelihood: risk.likelihood, srih_consequence: risk.consequence, srih_rating: risk.rating, srih_status: risk.status,
    srih_escalated: risk.escalation !== null,
    ...(risk.escalation ? { srih_escalatedto: risk.escalation.level, _srih_escalatedby_value: risk.escalation.byId, srih_escalatedon: risk.escalation.on } : {}),
    _srih_responsibleperson_value: risk.ownerId,
  }, placementOf(risk.scope, risk.sensitivity, risk.ownerId, daysBeforeT), "sensitive");
  if (risk.archived) {
    item.mockSeedForm.statecode = ARCHIVED;
    item.realInterfaceForm.statecode = ARCHIVED;
  }
  return item;
}

/** The rows that hang from one risk. History, event and relation rows take the risk's own scope and level (RS-02). */
function childItems(risk: LaidRisk): PackItem[] {
  const asTheRisk = (daysBeforeT: number) => placementOf(risk.scope, risk.sensitivity, risk.ownerId, daysBeforeT);
  const rowNumber = (id: string) => Number(id.slice(-12));
  const history = risk.history.map((entry) => makeHubRecordItem("risk-escalation", rowNumber(entry.id), {
    _srih_risk_value: risk.id, srih_entrytype: entry.entryType, srih_level: entry.level, _srih_actedby_value: entry.byId, srih_actedon: entry.on,
    ...(entry.note === null ? {} : { srih_note: entry.note }),
  }, asTheRisk(entry.daysBeforeT), "sensitive"));
  const events = risk.events.map((event) => makeHubRecordItem("escalation-event", rowNumber(event.id), {
    _srih_risk_value: risk.id, srih_risktitle: risk.title, srih_riskrating: risk.rating, srih_level: event.level,
    _srih_flaggedby_value: event.flaggedById, srih_flaggedon: event.flaggedOn, srih_recipients: JSON.stringify(event.recipients),
    srih_notnotifiedcount: event.notNotifiedCount,
  }, asTheRisk(event.daysBeforeT), "general-personal"));
  const links = risk.links.map((link) => makeHubRecordItem("link", link.number, {
    _srih_person_value: link.personId, _srih_artefact_value: risk.id, srih_linktype: "mentioned", _srih_role_value: link.roleId,
    srih_rolesource: "user", srih_linkdate: new Date(Date.UTC(2026, 11, 1 - link.daysBeforeT)).toISOString().slice(0, 10),
  }, placementOf(link.scope, link.sensitivity, risk.ownerId, link.daysBeforeT), "general"));
  const relations = risk.relations.map((relation) => makeHubRecordItem("risk-relation", relation.number, {
    _srih_risk_value: risk.id, srih_relatedtable: `srih_${relation.table}`, srih_relatedrecord: relation.recordId,
  }, asTheRisk(14), "general"));
  return [...history, ...events, ...links, ...relations];
}

export function riskItemsOf(layout: RiskLayout, people: readonly RecordPerson[]): PackItem[] {
  return [
    ...categoryItems(layout, people),
    ...settingItems(layout, people),
    ...layout.risks.map((risk, index) => riskItem(risk, index + 1)),
    ...layout.risks.flatMap(childItems),
  ];
}

/** The seeded users of the generated pack, for a caller (a test) that has not just derived them. */
const generatedUsers = (): SeededHubUserEntry[] =>
  (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;

/** Every risk item, in a fixed order. The generator passes the seeded users it has just derived. */
export function createRiskItems(users: readonly SeededHubUserEntry[] = generatedUsers()): PackItem[] {
  return riskItemsOf(layoutRisks(users), users);
}
