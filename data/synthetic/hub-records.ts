// The hub's own records for the records seed (SYS-006): the nine kinds of FR-036, their
// reference rows, the access plants, the N2 canaries and the two fault fixtures (FR-038, FR-041).
// Every value is invented. Rows are in the shape of the Web API contract (record-store-webapi.openapi.yaml),
// so the seed's mock form and real-interface form are the same row.
import type { MockSeedItem } from "./seed-access";
import { computePermittedViewers } from "./seed-access";
import { SEEDED_USERS } from "./seeded-users";
import type { HubRecordMeta, PackItem, Sensitivity } from "./types";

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

function responsibleFor(combination: Combination) {
  // A user who holds the record's scope and is cleared to its sensitivity, so the record has an accountable owner who can see it.
  const owner = SEEDED_USERS.find((user) => user.scopes.includes(combination.scope) && user.clearance === "restricted")!;
  return owner;
}

interface Placement {
  scope: string;
  sensitivity: Sensitivity;
  responsiblePersonId: string;
  dateOffset: number;
  accessPlant?: boolean;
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
  if (placement.accessPlant) hubRecord.accessPlant = true;
  return {
    itemId: itemId(kind, number),
    kind,
    hubRecord,
    scope: placement.scope,
    sensitivity: placement.sensitivity,
    responsiblePersonId: placement.responsiblePersonId,
    dateOffset: placement.dateOffset,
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
// Access plants (FR-041): an interaction, a commitment and an issue for each combination, plus a restricted
// Network person and a restricted Retail-facing position. 6 + 6 + 6 + 2 = 20.
const PLANT_KINDS_PER_COMBINATION: readonly HubKind[] = ["interaction", "commitment", "issue"];

function placementFor(combination: Combination, kind: HubKind, plantExtra = false): Placement {
  return {
    scope: combination.scope,
    sensitivity: combination.sensitivity,
    responsiblePersonId: responsibleFor(combination).personaId,
    dateOffset: -(combination.index * 5 + 1),
    accessPlant: PLANT_KINDS_PER_COMBINATION.includes(kind) || plantExtra,
  };
}

function userNumberOf(personaId: string): number {
  return Number(personaId.slice(-3));
}

function createCombinationItems(combination: Combination): PackItem[] {
  const n = combination.index + 1;
  const owner = userNumberOf(responsibleFor(combination).personaId);
  const code = combination.code;
  const lower = code.toLowerCase();
  const items: PackItem[] = [];

  items.push(makeItem("organisation", n, {
    name: `Synthetic Organisation ${code}`, _srih_group_value: STAKEHOLDER_GROUP_ID, srih_organisationtype: "agency", srih_status: "active",
    srih_nextreviewdate: "2027-06-01", ...responsibleColumn(owner),
  }, placementFor(combination, "organisation"), "general"));

  items.push(makeItem("person", n, {
    firstname: "Synth", lastname: `Contact${code.replace("-", "")}`, fullname: `Synth Contact${code.replace("-", "")}`,
    _parentcustomerid_value: rowId("organisation", n), jobtitle: "Policy officer", emailaddress1: `contact-${lower}@example.invalid`,
    srih_persontype: "external", srih_personstatus: "active", srih_source: "synthetic pack", srih_verified: true, ...responsibleColumn(owner),
  }, placementFor(combination, "person", combination.index === 2), "general-personal"));

  items.push(makeItem("interaction", n, {
    srih_subject: `Synthetic meeting ${code}`, srih_interactiontype: "meeting", srih_occurredat: daysBeforeT(combination.index * 5 + 1),
    srih_sourcetype: "synthetic", srih_status: "confirmed",
    srih_summary: text(combination, "INT", `Discussion of a synthetic planning topic ${code}.`),
    srih_decisions: `Synthetic decision ${code}.`, srih_outcomes: `Synthetic outcome ${code}.`,
    srih_notes: `Synthetic private note ${code}.`, srih_sentiment: "neutral", ...responsibleColumn(owner),
  }, placementFor(combination, "interaction"), "sensitive"));

  const linkNumber = n * 2 - 1;
  items.push(makeItem("link", linkNumber, {
    _srih_person_value: rowId("person", n), _srih_artefact_value: rowId("interaction", n), srih_linktype: "attendee",
    _srih_role_value: POLICY_SETTER_ROLE_ID, srih_rolesource: "user", srih_linkdate: daysBeforeT(combination.index * 5 + 1).slice(0, 10),
  }, placementFor(combination, "link"), "general"));
  items.push(makeItem("link", linkNumber + 1, {
    _srih_person_value: rowId("person", INTERNAL_PERSON_NUMBER[combination.scope]), _srih_artefact_value: rowId("interaction", n),
    srih_linktype: "attendee", _srih_role_value: PLACEHOLDER_CLIENT_ROLE_ID, srih_rolesource: "user",
    srih_linkdate: daysBeforeT(combination.index * 5 + 1).slice(0, 10),
  }, placementFor(combination, "link"), "general"));

  items.push(makeItem("commitment", n, {
    srih_title: `Synthetic commitment ${code}`, srih_madeby: "client", srih_description: text(combination, "COM", `Provide a synthetic briefing note ${code}.`),
    srih_status: "open", srih_duedate: daysBeforeT(-(combination.index * 5 + 14)).slice(0, 10), _srih_sourceinteraction_value: rowId("interaction", n),
    ...responsibleColumn(owner),
  }, placementFor(combination, "commitment"), "sensitive"));

  items.push(makeItem("issue", n, {
    srih_title: `Synthetic issue ${code}`, srih_issuetype: "issue", srih_status: "open",
    srih_stateofplay: `Synthetic state of play ${code}.`, srih_description: text(combination, "ISS", `A synthetic issue to track ${code}.`),
    ...responsibleColumn(owner),
  }, placementFor(combination, "issue"), "sensitive"));

  items.push(makeItem("position", n, {
    srih_title: `Synthetic position ${code}`, srih_positiontype: "policy", srih_status: "draft", srih_nextreviewdate: "2027-03-01",
    ...responsibleColumn(owner),
  }, placementFor(combination, "position", combination.index === 5), "general"));

  items.push(makeItem("position-version", n, {
    _srih_position_value: rowId("position", n), srih_versionnumber: 1, srih_status: "draft", srih_locked: false,
    srih_body: text(combination, "PVR", `Synthetic position wording ${code}.`),
  }, placementFor(combination, "position-version"), "sensitive"));

  items.push(makeItem("risk", n, {
    srih_title: `Synthetic risk ${code}`, srih_description: text(combination, "RSK", `A synthetic risk to watch ${code}.`),
    srih_actions: `Synthetic mitigation ${code}.`, srih_likelihood: 3, srih_consequence: 3, srih_rating: 9, srih_status: "open",
    srih_escalated: false, ...responsibleColumn(owner),
  }, placementFor(combination, "risk"), "sensitive"));

  items.push(makeItem("assessment", n, {
    _srih_stakeholder_value: rowId("person", n), srih_statusrating: "steady", srih_sentiment: "neutral", srih_power: 3, srih_proximity: 3,
    srih_interest: 3, srih_urgency: 2, srih_priorityscore: 3,
    srih_comment: text(combination, "ASM", `Synthetic assessment comment ${code}.`),
    _srih_assessedby_value: SEEDED_USERS[owner - 1].hubUserId, srih_assessedon: daysBeforeT(combination.index * 5 + 1),
  }, placementFor(combination, "assessment"), "opinion"));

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
      srih_source: "synthetic pack", srih_verified: true, ...responsibleColumn(userNumberOf(responsibleFor(combination).personaId)),
    }, { ...placementFor(combination, "person"), accessPlant: false }, "general-personal");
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

/** Every hub record of the pack, in a fixed order. The same call always gives the same items. */
export function createHubRecordItems(): PackItem[] {
  return [
    ...createReferenceItems(),
    ...COMBINATIONS.flatMap(createCombinationItems),
    ...createInternalPersonItems(),
    createCrossScopeLink(),
  ];
}

// ---------------------------------------------------------------------------------------------
// The two fault fixtures: seed items only, never pack items, left out of every count (FR-041)

/** Builds the seed item for a hub-record pack item, with the viewers worked out by RS-09. */
export function deriveHubSeedItem(item: PackItem): MockSeedItem {
  return {
    itemId: item.itemId,
    scope: item.scope,
    sensitivity: item.sensitivity,
    responsiblePersonId: item.responsiblePersonId!,
    permittedViewers: computePermittedViewers(item.scope, item.sensitivity),
    dateOffset: item.dateOffset ?? 0,
    realInterfaceForm: item.realInterfaceForm,
    mockSeedForm: item.mockSeedForm,
    rebasingRuleId: item.rebasingRuleId ?? "rebasing-t",
    simulatedMarking: true,
    dataClass: item.dataClass,
  };
}

export function createFaultFixtures(): MockSeedItem[] {
  const combination = COMBINATIONS[0];
  const duplicateRow: Row = {
    "@srih.entitySet": "srih_interactions",
    srih_interactionid: "5eedfa01-0000-4000-8000-000000000001",
    srih_scope: SCOPE_OPTION.network,
    srih_sensitivity: SENSITIVITY_OPTION.general,
    statecode: 0,
    srih_subject: "Synthetic fault fixture: returned twice in duplicate mode",
    srih_interactiontype: "meeting",
    srih_occurredat: daysBeforeT(2),
    srih_status: "draft",
    _srih_responsibleperson_value: SEEDED_USERS[1].hubUserId,
  };
  // The scope option below is not on the contract's list, so the row fails its table schema in bad-data mode.
  const malformedRow: Row = { ...duplicateRow, srih_interactionid: "5eedfa02-0000-4000-8000-000000000002", srih_scope: "not-a-scope", srih_subject: "Synthetic fault fixture: malformed on purpose" };
  const viewers = computePermittedViewers("network", "general");
  return [
    ["FAULT-SYS006-DUPLICATE", duplicateRow],
    ["FAULT-SYS006-MALFORMED", malformedRow],
  ].map(([id, row]) => ({
    itemId: id as string,
    scope: combination.scope,
    sensitivity: "general" as const,
    responsiblePersonId: SEEDED_USERS[1].personaId,
    permittedViewers: viewers,
    dateOffset: -2,
    realInterfaceForm: { ...(row as Row) },
    mockSeedForm: row as Row,
    rebasingRuleId: "rebasing-t",
    simulatedMarking: true as const,
    dataClass: "general" as const,
  }));
}
