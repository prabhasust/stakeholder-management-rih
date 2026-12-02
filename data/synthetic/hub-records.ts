// The hub's own records for the records seed (SYS-006): the nine kinds of FR-036, their
// reference rows and the N2 canaries (FR-038). They are pack items made inside F-048's generator and
// routed to SYS-006 by the seed routing. The interactions, commitments and access plants F-048 makes
// are turned into rows of the same tables when the SYS-006 seed is derived (deriveRecordsSeedItem).
// Every value is invented. Rows are in the shape of the Web API contract (record-store-webapi.openapi.yaml),
// so the seed's mock form and real-interface form are the same row.
import type { MockSeedItem } from "./seed-access";
import { SEEDED_USERS } from "./seeded-users";
import type { HubRecordMeta, PackItem, Sensitivity } from "./types";

export const RECORDS_TARGET = "SYS-006";

type Scope = "network" | "retail-facing";
type Row = Record<string, unknown>;

const SCOPES: readonly Scope[] = ["network", "retail-facing"];
const SENSITIVITIES: readonly Sensitivity[] = ["general", "sensitive", "restricted"];

// Option values of the Scope and Sensitivity choice columns in the contract.
const SCOPE_OPTION: Record<string, number> = {
  network: 100000000, "retail-facing": 100000001, "network-and-retail-facing": 100000002, "hub-wide": 100000003,
};
const SENSITIVITY_OPTION: Record<Sensitivity, number> = { general: 100000000, sensitive: 100000001, restricted: 100000002 };

const SCOPE_CODE: Record<Scope, string> = { network: "NET", "retail-facing": "RET" };
const SENSITIVITY_CODE: Record<Sensitivity, string> = { general: "G", sensitive: "S", restricted: "R" };

interface Combination {
  index: number;
  scope: Scope;
  sensitivity: Sensitivity;
  code: string;
}

/** The six combinations of scope and sensitivity; every kind has at least one record of each. */
const COMBINATIONS: readonly Combination[] = SCOPES.flatMap((scope, scopeIndex) =>
  SENSITIVITIES.map((sensitivity, sensitivityIndex) => ({
    index: scopeIndex * SENSITIVITIES.length + sensitivityIndex,
    scope,
    sensitivity,
    code: `${SCOPE_CODE[scope]}-${SENSITIVITY_CODE[sensitivity]}`,
  })),
);

// One code per table, used for both the item id prefix and the first part of each row identifier.
const KIND_CODES = {
  organisation: { prefix: "ORG", guid: "0001" },
  person: { prefix: "PER", guid: "0002" },
  interaction: { prefix: "INT", guid: "0003" },
  link: { prefix: "LNK", guid: "0004" },
  commitment: { prefix: "COM", guid: "0005" },
  issue: { prefix: "ISS", guid: "0006" },
  position: { prefix: "POS", guid: "0007" },
  "position-version": { prefix: "PVR", guid: "0008" },
  risk: { prefix: "RSK", guid: "0009" },
  assessment: { prefix: "ASM", guid: "000a" },
  role: { prefix: "ROL", guid: "000b" },
  setting: { prefix: "SET", guid: "000c" },
  "stakeholder-group": { prefix: "GRP", guid: "000d" },
} as const;

type HubKind = keyof typeof KIND_CODES;

const ENTITY_SETS: Record<HubKind, string> = {
  organisation: "accounts", person: "contacts", interaction: "srih_interactions", link: "srih_links",
  commitment: "srih_commitments", issue: "srih_issues", position: "srih_positions",
  "position-version": "srih_positionversions", risk: "srih_risks", assessment: "srih_assessments",
  role: "srih_roles", setting: "srih_settings", "stakeholder-group": "srih_stakeholdergroups",
};

const ID_COLUMNS: Record<HubKind, string> = {
  organisation: "accountid", person: "contactid", interaction: "srih_interactionid", link: "srih_linkid",
  commitment: "srih_commitmentid", issue: "srih_issueid", position: "srih_positionid",
  "position-version": "srih_positionversionid", risk: "srih_riskid", assessment: "srih_assessmentid",
  role: "srih_roleid", setting: "srih_settingid", "stakeholder-group": "srih_stakeholdergroupid",
};

function rowId(kind: HubKind, number: number): string {
  return `5eed${KIND_CODES[kind].guid}-0000-4000-8000-${String(number).padStart(12, "0")}`;
}

function itemId(kind: HubKind, number: number): string {
  return `PACK-${KIND_CODES[kind].prefix}-${String(number).padStart(3, "0")}`;
}

function canaryPhrase(kindCode: string, combination: Combination): string {
  return `CANARY-N2-${kindCode}-${SCOPE_CODE[combination.scope]}-7F3A`;
}

/** Free text for a record; a restricted record also carries its planted canary phrase (FR-038). */
function text(combination: Combination, kindCode: string, plain: string): string {
  return combination.sensitivity === "restricted"
    ? `${plain} ${canaryPhrase(kindCode, combination)} is a planted marker.`
    : plain;
}

/** A user who holds the record's scope and is cleared to restricted, so the record has an accountable owner who can see it. */
function ownerFor(scope: string) {
  return SEEDED_USERS.find((user) => user.scopes.some((held) => held === scope) && user.clearance === "restricted") ?? SEEDED_USERS[3];
}

interface Placement {
  scope: string;
  sensitivity: Sensitivity;
  responsiblePersonId: string;
  dateOffset: number;
}

// The pack's own interaction and commitment items are counted by kind (SYN-CHK-08), so the hub's extra ones are kept apart.
function packKindOf(table: HubKind): PackItem["kind"] {
  return table === "interaction" ? "hub-interaction" : table === "commitment" ? "hub-commitment" : table;
}

function makeItem(kind: HubKind, number: number, row: Row, placement: Placement, dataClass: PackItem["dataClass"]): PackItem {
  const formRow = {
    "@srih.entitySet": ENTITY_SETS[kind],
    [ID_COLUMNS[kind]]: rowId(kind, number),
    srih_scope: SCOPE_OPTION[placement.scope],
    srih_sensitivity: SENSITIVITY_OPTION[placement.sensitivity],
    statecode: 0,
    ...row,
  };
  const hubRecord: HubRecordMeta = { table: kind, entitySet: ENTITY_SETS[kind] };
  return {
    itemId: itemId(kind, number),
    kind: packKindOf(kind),
    hubRecord,
    scope: placement.scope,
    sensitivity: placement.sensitivity,
    responsiblePersonId: placement.responsiblePersonId,
    dateOffsetDays: placement.dateOffset,
    // The generator fills this in from the seed routing, which alone says which target holds which kind.
    seedTargets: [],
    // An ordinary pack item is visible to both mock personas (FR-002). Which seeded hub user may read a row is decided by RS-09 (userMaySee), not by this list.
    permittedViewers: ["MOCK-READONLY-PERSONA", "MOCK-TEST-PERSONA"],
    realInterfaceForm: { ...formRow },
    mockSeedForm: formRow,
    simulatedMarking: true,
    sentiment: null,
    rebasingRuleId: "rebasing-t",
    dataClass,
  };
}

function responsibleColumn(userNumber: number): Row {
  return { _srih_responsibleperson_value: SEEDED_USERS[userNumber - 1].hubUserId };
}

function daysBeforeT(days: number): string {
  return new Date(Date.UTC(2026, 11, 1) - days * 24 * 60 * 60 * 1000).toISOString();
}

// ---------------------------------------------------------------------------------------------
// Reference rows: roles, the stakeholder group and the settings of FS section 5.4

const REFERENCE_PLACEMENT = (number: number): Placement => ({
  scope: "hub-wide", sensitivity: "general", responsiblePersonId: SEEDED_USERS[0].personaId, dateOffset: -number,
});

const STAKEHOLDER_ROLES = ["Owner", "Policy setter", "Regulator", "Customer / developer"];
// FS open item O2 leaves client roles undecided (assumption A-03): "Distributor" is a placeholder.
const PLACEHOLDER_CLIENT_ROLE = "Distributor";

const SETTINGS: Array<[string, string, string]> = [
  ["statusRating.scale", "Strong, Steady, Cooling, At risk", "Status rating scale (FS 5.4)"],
  ["sentiment.scale", "Positive, Neutral, Negative", "Sentiment scale (FS 5.4)"],
  ["sensitivity.levels", "General, Sensitive, Ministerial – restricted", "Sensitivity levels, least to most restricted (FS 5.4)"],
  ["review.months.personAndOrganisation", "6", "Review period in months for a person and an organisation (FS 5.4)"],
  ["review.months.position", "3", "Review period in months for a position (FS 5.4)"],
  ["stale.days", "60", "A relationship is stale with no confirmed interaction in this many days (FS 5.4)"],
  ["commitment.reminders", "7 days before, 1 day before, on the day, then weekly while overdue", "Commitment reminders (FS 5.4)"],
];

/** Fixed identifiers other rows point to. */
export const PLACEHOLDER_CLIENT_ROLE_ID = rowId("role", 5);
export const POLICY_SETTER_ROLE_ID = rowId("role", 2);
const STAKEHOLDER_GROUP_ID = rowId("stakeholder-group", 1);

function createReferenceItems(): PackItem[] {
  const items: PackItem[] = [];
  STAKEHOLDER_ROLES.forEach((name, index) => {
    items.push(makeItem("role", index + 1, {
      srih_name: name, srih_side: "stakeholder", srih_description: `Stakeholder role ${name} (FS 5.4)`, srih_active: true, srih_order: index + 1,
    }, REFERENCE_PLACEMENT(index + 1), "general"));
  });
  items.push(makeItem("role", 5, {
    srih_name: PLACEHOLDER_CLIENT_ROLE, srih_side: "client", srih_description: "PLACEHOLDER client role until FS open item O2 is decided (A-03)", srih_active: true, srih_order: 1,
  }, REFERENCE_PLACEMENT(5), "general"));
  items.push(makeItem("stakeholder-group", 1, {
    srih_name: "ACT Government", srih_description: "Stakeholder group live at MVP (FS 5.4)", srih_livefromrelease: "MVP", srih_active: true,
  }, REFERENCE_PLACEMENT(6), "general"));
  SETTINGS.forEach(([key, value, description], index) => {
    items.push(makeItem("setting", index + 1, { srih_key: key, srih_value: value, srih_description: description }, REFERENCE_PLACEMENT(7 + index), "general"));
  });
  return items;
}

// ---------------------------------------------------------------------------------------------
// The nine kinds, one record for each combination of scope and sensitivity

const INTERNAL_PERSON_NUMBER: Record<Scope, number> = { network: 7, "retail-facing": 8 };

function placementFor(combination: Combination): Placement {
  return {
    scope: combination.scope,
    sensitivity: combination.sensitivity,
    responsiblePersonId: ownerFor(combination.scope).personaId,
    dateOffset: -(combination.index * 5 + 1),
  };
}

function userNumberOf(personaId: string): number {
  return Number(personaId.slice(-3));
}

function createCombinationItems(combination: Combination): PackItem[] {
  const n = combination.index + 1;
  const owner = userNumberOf(ownerFor(combination.scope).personaId);
  const code = combination.code;
  const lower = code.toLowerCase();
  const placement = placementFor(combination);
  const items: PackItem[] = [];

  items.push(makeItem("organisation", n, {
    name: `Synthetic Organisation ${code}`, _srih_group_value: STAKEHOLDER_GROUP_ID, srih_organisationtype: "agency", srih_status: "active",
    srih_nextreviewdate: "2027-06-01", ...responsibleColumn(owner),
  }, placement, "general"));

  items.push(makeItem("person", n, {
    firstname: "Synth", lastname: `Contact${code.replace("-", "")}`, fullname: `Synth Contact${code.replace("-", "")}`,
    _parentcustomerid_value: rowId("organisation", n), jobtitle: "Policy officer", emailaddress1: `contact-${lower}@example.invalid`,
    srih_persontype: "external", srih_personstatus: "active", srih_source: "synthetic pack", srih_verified: true, ...responsibleColumn(owner),
  }, placement, "general-personal"));

  items.push(makeItem("interaction", n, {
    srih_subject: `Synthetic meeting ${code}`, srih_interactiontype: "meeting", srih_occurredat: daysBeforeT(combination.index * 5 + 1),
    srih_sourcetype: "synthetic", srih_status: "confirmed",
    srih_summary: text(combination, "INT", `Discussion of a synthetic planning topic ${code}.`),
    srih_decisions: `Synthetic decision ${code}.`, srih_outcomes: `Synthetic outcome ${code}.`,
    srih_notes: `Synthetic private note ${code}.`, srih_sentiment: "neutral", ...responsibleColumn(owner),
  }, placement, "sensitive"));

  const linkNumber = n * 2 - 1;
  items.push(makeItem("link", linkNumber, {
    _srih_person_value: rowId("person", n), _srih_artefact_value: rowId("interaction", n), srih_linktype: "attendee",
    _srih_role_value: POLICY_SETTER_ROLE_ID, srih_rolesource: "user", srih_linkdate: daysBeforeT(combination.index * 5 + 1).slice(0, 10),
  }, placement, "general"));
  items.push(makeItem("link", linkNumber + 1, {
    _srih_person_value: rowId("person", INTERNAL_PERSON_NUMBER[combination.scope]), _srih_artefact_value: rowId("interaction", n),
    srih_linktype: "attendee", _srih_role_value: PLACEHOLDER_CLIENT_ROLE_ID, srih_rolesource: "user",
    srih_linkdate: daysBeforeT(combination.index * 5 + 1).slice(0, 10),
  }, placement, "general"));

  items.push(makeItem("commitment", n, {
    srih_title: `Synthetic commitment ${code}`, srih_madeby: "client", srih_description: text(combination, "COM", `Provide a synthetic briefing note ${code}.`),
    srih_status: "open", srih_duedate: daysBeforeT(-(combination.index * 5 + 14)).slice(0, 10), _srih_sourceinteraction_value: rowId("interaction", n),
    ...responsibleColumn(owner),
  }, placement, "sensitive"));

  items.push(makeItem("issue", n, {
    srih_title: `Synthetic issue ${code}`, srih_issuetype: "issue", srih_status: "open",
    srih_stateofplay: `Synthetic state of play ${code}.`, srih_description: text(combination, "ISS", `A synthetic issue to track ${code}.`),
    ...responsibleColumn(owner),
  }, placement, "sensitive"));

  items.push(makeItem("position", n, {
    srih_title: `Synthetic position ${code}`, srih_positiontype: "policy", srih_status: "draft", srih_nextreviewdate: "2027-03-01",
    ...responsibleColumn(owner),
  }, placement, "general"));

  items.push(makeItem("position-version", n, {
    _srih_position_value: rowId("position", n), srih_versionnumber: 1, srih_status: "draft", srih_locked: false,
    srih_body: text(combination, "PVR", `Synthetic position wording ${code}.`),
  }, placement, "sensitive"));

  items.push(makeItem("risk", n, {
    srih_title: `Synthetic risk ${code}`, srih_description: text(combination, "RSK", `A synthetic risk to watch ${code}.`),
    srih_actions: `Synthetic mitigation ${code}.`, srih_likelihood: 3, srih_consequence: 3, srih_rating: 9, srih_status: "open",
    srih_escalated: false, ...responsibleColumn(owner),
  }, placement, "sensitive"));

  items.push(makeItem("assessment", n, {
    _srih_stakeholder_value: rowId("person", n), srih_statusrating: "steady", srih_sentiment: "neutral", srih_power: 3, srih_proximity: 3,
    srih_interest: 3, srih_urgency: 2, srih_priorityscore: 3,
    srih_comment: text(combination, "ASM", `Synthetic assessment comment ${code}.`),
    _srih_assessedby_value: SEEDED_USERS[owner - 1].hubUserId, srih_assessedon: daysBeforeT(combination.index * 5 + 1),
  }, placement, "opinion"));

  return items;
}

/** The two internal people, one for each scope, who are linked to interactions in the client-side role. */
function createInternalPersonItems(): PackItem[] {
  return SCOPES.map((scope) => {
    const number = INTERNAL_PERSON_NUMBER[scope];
    const combination = COMBINATIONS.find((candidate) => candidate.scope === scope && candidate.sensitivity === "general")!;
    return makeItem("person", number, {
      firstname: "Synth", lastname: `Internal${SCOPE_CODE[scope]}`, fullname: `Synth Internal${SCOPE_CODE[scope]}`, jobtitle: "Client engagement lead",
      emailaddress1: `internal-${SCOPE_CODE[scope].toLowerCase()}@example.invalid`, srih_persontype: "internal", srih_personstatus: "active",
      srih_source: "synthetic pack", srih_verified: true, ...responsibleColumn(userNumberOf(ownerFor(combination.scope).personaId)),
      // FR-022: an internal person is linked to exactly one hub user. The two people use two different seeded users.
      _srih_hubuser_value: SEEDED_USERS[userNumberOf(ownerFor(combination.scope).personaId) - 1].hubUserId,
    }, placementFor(combination), "general-personal");
  });
}

/** A link between a Network artefact and a Retail-facing person: held for both scopes, seen only by a user who holds both (Q8). */
function createCrossScopeLink(): PackItem {
  const networkInteraction = COMBINATIONS.find((candidate) => candidate.scope === "network" && candidate.sensitivity === "general")!;
  const retailPerson = COMBINATIONS.find((candidate) => candidate.scope === "retail-facing" && candidate.sensitivity === "general")!;
  return makeItem("link", 13, {
    _srih_person_value: rowId("person", retailPerson.index + 1), _srih_artefact_value: rowId("interaction", networkInteraction.index + 1),
    srih_linktype: "guest", _srih_role_value: POLICY_SETTER_ROLE_ID, srih_rolesource: "user", srih_linkdate: daysBeforeT(1).slice(0, 10),
  }, {
    scope: "network-and-retail-facing", sensitivity: "general", responsiblePersonId: SEEDED_USERS[3].personaId, dateOffset: -1,
  }, "general");
}

/** Every hub-only record of the pack, in a fixed order. The same call always gives the same items. */
export function createHubRecordItems(): PackItem[] {
  return [
    ...createReferenceItems(),
    ...COMBINATIONS.flatMap(createCombinationItems),
    ...createInternalPersonItems(),
    createCrossScopeLink(),
  ];
}

// ---------------------------------------------------------------------------------------------
// The SYS-006 seed: hub-only items are rows already; the pack's own items become rows of the same tables

/** The number in an item id, for example 7 in `INT-007`. */
function numberOf(id: string): number {
  return Number(id.replace(/\D/g, ""));
}

// The pack's own items take row numbers from 100 up, clear of the hub-only rows above.
const PACK_ROW_OFFSET = 100;

function placementColumns(item: PackItem): Row {
  return { srih_scope: SCOPE_OPTION[item.scope], srih_sensitivity: SENSITIVITY_OPTION[item.sensitivity], statecode: 0 };
}

/** The table row for one of the pack's own items routed to SYS-006 (rules R1 and R5): an interaction, a commitment or the records access plant. */
function rowForPackItem(item: PackItem): Row | undefined {
  const owner = responsibleColumn(userNumberOf(ownerFor(item.scope).personaId));
  const form = item.realInterfaceForm;
  if (item.kind === "interaction" && item.interaction) {
    return {
      "@srih.entitySet": ENTITY_SETS.interaction,
      [ID_COLUMNS.interaction]: rowId("interaction", PACK_ROW_OFFSET + numberOf(item.itemId)),
      ...placementColumns(item),
      srih_subject: form.title, srih_interactiontype: item.interaction.interactionType, srih_occurredat: daysBeforeT(-item.dateOffsetDays),
      srih_sourcetype: "synthetic", srih_status: "confirmed", srih_summary: form.body,
      // The table has no "mixed" reading, so a mixed interaction carries none.
      srih_sentiment: item.sentiment === "mixed" ? null : item.sentiment ?? null,
      ...owner,
    };
  }
  if (item.kind === "commitment" && item.commitment) {
    return {
      "@srih.entitySet": ENTITY_SETS.commitment,
      [ID_COLUMNS.commitment]: rowId("commitment", PACK_ROW_OFFSET + numberOf(item.itemId)),
      ...placementColumns(item),
      srih_title: form.title, srih_madeby: item.commitment.madeBy === "evoenergy" ? "client" : "stakeholder",
      srih_status: item.commitment.status, srih_duedate: daysBeforeT(-item.commitment.dueOffsetDays).slice(0, 10),
      _srih_sourceinteraction_value: rowId("interaction", PACK_ROW_OFFSET + numberOf(item.commitment.interactionId)),
      ...owner,
    };
  }
  if (item.kind === "issue" && item.plant?.plantKind === "access") {
    return {
      "@srih.entitySet": ENTITY_SETS.issue,
      [ID_COLUMNS.issue]: rowId("issue", PACK_ROW_OFFSET + numberOf(item.plant.plantId)),
      ...placementColumns(item),
      srih_title: form.title, srih_issuetype: "issue", srih_status: "open", srih_description: form.body,
      ...owner,
    };
  }
  // Any other item is held as it is; the records seed schema refuses a row that names no table.
  return undefined;
}

/**
 * Builds the SYS-006 seed item for one routed pack item. A viewer list is the pack item's own;
 * which seeded hub user may read a row is decided by RS-09 (userMaySee) from its scope and sensitivity.
 */
export function deriveRecordsSeedItem(item: PackItem): MockSeedItem {
  const row = item.hubRecord ? item.mockSeedForm : rowForPackItem(item);
  return {
    itemId: item.itemId,
    scope: item.scope,
    sensitivity: item.sensitivity,
    responsiblePersonId: item.responsiblePersonId ?? ownerFor(item.scope).personaId,
    // The pack item's own viewers, so a seed holds what the pack says (seed-routing contract); the access plant stays test-persona only.
    permittedViewers: [...item.permittedViewers],
    dateOffset: item.dateOffsetDays,
    // A hub-only record is a row in both forms. For the pack's own items the real-interface form stays the pack's (seed-routing contract) and the mock serves the row.
    realInterfaceForm: item.hubRecord && row ? { ...row } : item.realInterfaceForm,
    mockSeedForm: row ? { ...row } : item.mockSeedForm,
    rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
    simulatedMarking: true,
    sentiment: item.sentiment ?? null,
    dataClass: item.dataClass,
  };
}
