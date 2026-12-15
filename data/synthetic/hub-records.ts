// The hub's own records for the records seed (SYS-006): the nine kinds of FR-036, their
// reference rows and the N2 canaries (FR-038). They are pack items made inside F-048's generator and
// routed to SYS-006 by the seed routing. The interactions, commitments and access plants F-048 makes
// are turned into rows of the same tables when the SYS-006 seed is derived (deriveRecordsSeedItem).
// Every value is invented. Rows are in the shape of the Web API contract (record-store-webapi.openapi.yaml),
// so the seed's mock form and real-interface form are the same row.
import type { MockSeedItem } from "./seed-access";
import { seededUsers } from "./seeded-users";
import type { HubRecordMeta, PackItem, Sensitivity } from "./types";

export const RECORDS_TARGET = "SYS-006";

/**
 * The seeded hub users a record can name as its responsible person, assessor or hub user (F-006 T031 (a)). The
 * generator passes the users it has just derived from the identity seed; anything else (a test) gets the loaded ones.
 */
export interface RecordPerson {
  hubUserId: string;
  roles: readonly string[];
  scopes: readonly string[];
  clearance: Partial<Record<string, Sensitivity>>;
}

function loadedPeople(): readonly RecordPerson[] {
  return seededUsers();
}

const byHubUserId = (first: RecordPerson, second: RecordPerson) => first.hubUserId.localeCompare(second.hubUserId);

/** The first of a sorted list of candidates; the generator stops if a case it needs has nobody. */
function firstOf(candidates: readonly RecordPerson[], need: string): RecordPerson {
  const [first] = [...candidates].sort(byHubUserId);
  if (!first) throw new Error(`hub-records-no-seeded-user ${need}`);
  return first;
}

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
  document: { prefix: "DOC", guid: "000e" },
  // F-014 (T014): the register's owner assignments and its classification values.
  "relationship-assignment": { prefix: "ASG", guid: "000f" },
  category: { prefix: "CAT", guid: "0010" },
  // F-016 (T012): the interaction topics.
  topic: { prefix: "TOP", guid: "0011" },
  // F-023 (T017): a risk's escalation history, its escalation events and its related records.
  "risk-escalation": { prefix: "RES", guid: "0012" },
  "escalation-event": { prefix: "REV", guid: "0013" },
  "risk-relation": { prefix: "RRL", guid: "0014" },
  // F-018 (T020): the capture records.
  "capture-item": { prefix: "CAI", guid: "0015" },
  "calendar-opt-in": { prefix: "COI", guid: "0016" },
  "calendar-read-point": { prefix: "CRP", guid: "0017" },
  "capture-rate": { prefix: "CRT", guid: "0018" },
  // F-021 (T024): a commitment's history of due date, owner and status changes. 0019, as F-018 merged first with 0015 to 0018.
  "commitment-history": { prefix: "CHI", guid: "0019" },
  // F-024 (T019): a document's links to further records, and its change history.
  "document-link": { prefix: "DLK", guid: "001a" },
  "document-history": { prefix: "DHI", guid: "001b" },
  // F-035 (T009): the feed entries, follows, mentions and noted marks. 0025 to 0028 are the next free codes: F-024 holds
  // 001a and 001b on the base, F-015 stages 001c and F-034 0020 to 0024 (the F-035 codes were 001a to 001d, then 001c to 001f).
  activity: { prefix: "ACT", guid: "0025" },
  follow: { prefix: "FOL", guid: "0026" },
  mention: { prefix: "MEN", guid: "0027" },
  "noted-mark": { prefix: "NTD", guid: "0028" },
  // F-034 (T015): the reference tables and usage tables of CR-03 and CR-04. Item ids of these rows are `PACK-ADM-nnnn`
  // (admin-items.ts), so the prefix is not used for them; it is kept so every kind has the same shape. 0020 to 0024: F-024
  // holds 001a and 001b on the base, and F-035 and F-015 stage 001c to 001f (001a to 001e before the base merge).
  "interaction-type": { prefix: "ITY", guid: "0020" },
  "rating-value": { prefix: "RTV", guid: "0021" },
  "weekly-activity": { prefix: "WKA", guid: "0022" },
  // F-015 (T011): its role suggestions (PACK-AIS-1nnnn) are rows of the same table, so they share this code (001c before
  // the F-034 base merge) and its pack kind.
  "ai-suggestion": { prefix: "AIS", guid: "0023" },
  "measure-result": { prefix: "MSR", guid: "0024" },
  // F-022 (T022): the relation of an issue to an interaction (CR-F022-11). 0030 is clear of every code above and of those staged elsewhere.
  "issue-interaction": { prefix: "IIN", guid: "0030" },
} as const;

type HubKind = keyof typeof KIND_CODES;

const ENTITY_SETS: Record<HubKind, string> = {
  organisation: "accounts", person: "contacts", interaction: "srih_interactions", link: "srih_links",
  commitment: "srih_commitments", issue: "srih_issues", position: "srih_positions",
  "position-version": "srih_positionversions", risk: "srih_risks", assessment: "srih_assessments",
  role: "srih_roles", setting: "srih_settings", "stakeholder-group": "srih_stakeholdergroups", document: "srih_documents",
  "relationship-assignment": "srih_relationshipassignments", category: "srih_categories", topic: "srih_topics",
  "risk-escalation": "srih_riskescalations", "escalation-event": "srih_escalationevents", "risk-relation": "srih_riskrelations",
  "capture-item": "srih_captureitems", "calendar-opt-in": "srih_calendaroptins", "calendar-read-point": "srih_calendarreadpoints",
  "capture-rate": "srih_capturerates",
  "commitment-history": "srih_commitmenthistories",
  "document-link": "srih_documentlinks", "document-history": "srih_documenthistories",
  activity: "srih_activities", follow: "srih_follows", mention: "srih_mentions", "noted-mark": "srih_notedmarks",
  "interaction-type": "srih_interactiontypes", "rating-value": "srih_ratingvalues", "weekly-activity": "srih_weeklyactivities",
  "ai-suggestion": "srih_aisuggestions", "measure-result": "srih_measureresults", "issue-interaction": "srih_issueinteractions",
};

const ID_COLUMNS: Record<HubKind, string> = {
  organisation: "accountid", person: "contactid", interaction: "srih_interactionid", link: "srih_linkid",
  commitment: "srih_commitmentid", issue: "srih_issueid", position: "srih_positionid",
  "position-version": "srih_positionversionid", risk: "srih_riskid", assessment: "srih_assessmentid",
  role: "srih_roleid", setting: "srih_settingid", "stakeholder-group": "srih_stakeholdergroupid", document: "srih_documentid",
  "relationship-assignment": "srih_relationshipassignmentid", category: "srih_categoryid", topic: "srih_topicid",
  "risk-escalation": "srih_riskescalationid", "escalation-event": "srih_escalationeventid", "risk-relation": "srih_riskrelationid",
  "capture-item": "srih_captureitemid", "calendar-opt-in": "srih_calendaroptinid", "calendar-read-point": "srih_calendarreadpointid",
  "capture-rate": "srih_capturerateid",
  "commitment-history": "srih_commitmenthistoryid",
  "document-link": "srih_documentlinkid", "document-history": "srih_documenthistoryid",
  activity: "srih_activityid", follow: "srih_followid", mention: "srih_mentionid", "noted-mark": "srih_notedmarkid",
  "interaction-type": "srih_interactiontypeid", "rating-value": "srih_ratingvalueid", "weekly-activity": "srih_weeklyactivityid",
  "ai-suggestion": "srih_aisuggestionid", "measure-result": "srih_measureresultid", "issue-interaction": "srih_issueinteractionid",
};

function rowId(kind: HubKind, number: number): string {
  return `5eed${KIND_CODES[kind].guid}-0000-4000-8000-${String(number).padStart(12, "0")}`;
}

/** The row identifier of a records-seed row, read from its table's id column (undefined for a row of no known table). */
export function rowIdOf(form: Record<string, unknown>): string | undefined {
  const entitySet = String(form["@srih.entitySet"] ?? "");
  const kind = (Object.keys(ENTITY_SETS) as HubKind[]).find((candidate) => ENTITY_SETS[candidate] === entitySet);
  return kind === undefined ? undefined : form[ID_COLUMNS[kind]] as string | undefined;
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

/** A seeded user who holds both team scopes, so a record spanning both, or of no team scope, has an owner who can see it. */
function bothScopesOwner(people: readonly RecordPerson[]): RecordPerson {
  return firstOf(people.filter((user) => user.clearance.network === "restricted" && user.clearance["retail-facing"] === "restricted"), "both scopes, restricted");
}

/**
 * The record's accountable owner: a seeded engager who holds the record's scope cleared to restricted, so the owner can
 * see every record of the scope (T031 (a)). A record of no single team scope gets a user who holds both.
 */
function ownerFor(scope: string, people: readonly RecordPerson[] = loadedPeople()): RecordPerson {
  if (scope !== "network" && scope !== "retail-facing") return bothScopesOwner(people);
  return firstOf(people.filter((user) => user.roles.includes("engager") && user.clearance[scope] === "restricted"), `engager ${scope} restricted`);
}

/** The responsible person of reference rows: a seeded hub administrator, who owns configuration (data-model section 3). */
function referenceOwner(people: readonly RecordPerson[]): RecordPerson {
  return firstOf(people.filter((user) => user.roles.includes("hub_administrator")), "hub administrator");
}

interface Placement {
  scope: string;
  sensitivity: Sensitivity;
  responsiblePersonId: string;
  dateOffset: number;
}

// The pack's own interaction, commitment and document items are counted by kind (SYN-CHK-08) and a pack document is
// routed to the files mock (R4), so the hub's own rows of those tables are kept apart.
function packKindOf(table: HubKind): PackItem["kind"] {
  if (table === "interaction") return "hub-interaction";
  if (table === "commitment") return "hub-commitment";
  // A document's links and history are counted with the hub's own documents, not as kinds of their own (no schema change).
  if (table === "document" || table === "document-link" || table === "document-history") return "hub-document";
  return table;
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

function responsibleColumn(person: RecordPerson): Row {
  return { _srih_responsibleperson_value: person.hubUserId };
}

function daysBeforeT(days: number): string {
  return new Date(Date.UTC(2026, 11, 1) - days * 24 * 60 * 60 * 1000).toISOString();
}

// ---------------------------------------------------------------------------------------------
// Reference rows: roles, the stakeholder group and the settings of FS section 5.4

const referencePlacement = (people: readonly RecordPerson[], number: number): Placement => ({
  scope: "hub-wide", sensitivity: "general", responsiblePersonId: referenceOwner(people).hubUserId, dateOffset: -number,
});

/** One access setting row (F-006 T030): key, JSON value and a description marked as a placeholder. */
export interface AccessSettingRow { key: string; value: string; description: string }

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
  // F-021 (FR-013, ADR-F021-07): the default schedule as JSON, which the reminder rule reads: 7 days before, 1 day before,
  // on the day, then every 7 days while overdue (FS 5.4).
  // F-034 (CR-12, DEC-F034-05): the schedule is 7 days before, 1 day before and on the day. F-021 merged first and its
  // reminder rule and contract read this object form only, so the row keeps it: `[7,1,0]` days before is `[-7,-1,0]` here
  // (ASSUMPTION A-T015-01 in implementation-notes.md; a person decides whether F-034's list form replaces it).
  ["commitment.reminders", JSON.stringify({ offsetsDays: [-7, -1, 0], overdueEveryDays: 7 }), "Commitment reminders (FS 5.4)"],
];

/** Fixed identifiers other rows point to. */
export const PLACEHOLDER_CLIENT_ROLE_ID = rowId("role", 5);
export const POLICY_SETTER_ROLE_ID = rowId("role", 2);
const STAKEHOLDER_GROUP_ID = rowId("stakeholder-group", 1);

function createReferenceItems(people: readonly RecordPerson[], accessSettings: readonly AccessSettingRow[]): PackItem[] {
  const items: PackItem[] = [];
  STAKEHOLDER_ROLES.forEach((name, index) => {
    items.push(makeItem("role", index + 1, {
      srih_name: name, srih_side: "stakeholder", srih_description: `Stakeholder role ${name} (FS 5.4)`, srih_active: true, srih_order: index + 1,
    }, referencePlacement(people, index + 1), "general"));
  });
  items.push(makeItem("role", 5, {
    srih_name: PLACEHOLDER_CLIENT_ROLE, srih_side: "client", srih_description: "PLACEHOLDER client role until FS open item O2 is decided (A-03)", srih_active: true, srih_order: 1,
  }, referencePlacement(people, 5), "general"));
  items.push(makeItem("stakeholder-group", 1, {
    srih_name: "ACT Government", srih_description: "Stakeholder group live at MVP (FS 5.4)", srih_livefromrelease: "MVP", srih_active: true,
  }, referencePlacement(people, 6), "general"));
  SETTINGS.forEach(([key, value, description], index) => {
    items.push(makeItem("setting", index + 1, { srih_key: key, srih_value: value, srih_description: description }, referencePlacement(people, 7 + index), "general"));
  });
  // F-006 (T030): the seven access setting rows follow the FS 5.4 settings, as rows 8 to 14.
  accessSettings.forEach((row, index) => {
    const number = SETTINGS.length + index + 1;
    items.push(makeItem("setting", number, { srih_key: row.key, srih_value: row.value, srih_description: row.description }, referencePlacement(people, 6 + number), "general"));
  });
  return items;
}

// ---------------------------------------------------------------------------------------------
// The nine kinds, one record for each combination of scope and sensitivity

const INTERNAL_PERSON_NUMBER: Record<Scope, number> = { network: 7, "retail-facing": 8 };

function placementFor(combination: Combination, people: readonly RecordPerson[]): Placement {
  return {
    scope: combination.scope,
    sensitivity: combination.sensitivity,
    responsiblePersonId: ownerFor(combination.scope, people).hubUserId,
    dateOffset: -(combination.index * 5 + 1),
  };
}

function createCombinationItems(combination: Combination, people: readonly RecordPerson[]): PackItem[] {
  const n = combination.index + 1;
  const owner = ownerFor(combination.scope, people);
  const code = combination.code;
  const lower = code.toLowerCase();
  const placement = placementFor(combination, people);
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

  // F-022 (T023, CR-F022-08; data-model.md section 8): every placeholder position is a position statement. Position 2 is the
  // one that is approved, with its first version approved and locked (a position holds at most one open version, RS-24, and
  // position 2's other version is the Draft of the own-draft case). The others are never approved, with their owner as audience.
  const isApprovedPosition = n === 2;
  items.push(makeItem("position", n, {
    srih_title: `Synthetic position ${code}`, srih_positiontype: "position-statement", srih_status: isApprovedPosition ? "approved" : "never-approved",
    srih_nextreviewdate: "2027-03-01", srih_audience: isApprovedPosition ? [] : [owner.hubUserId],
    ...(isApprovedPosition ? { _srih_currentapprovedversion_value: rowId("position-version", n) } : {}),
    ...responsibleColumn(owner),
  }, placement, "general"));

  items.push(makeItem("position-version", n, {
    _srih_position_value: rowId("position", n), srih_versionnumber: 1, srih_status: isApprovedPosition ? "approved" : "draft", srih_locked: isApprovedPosition,
    srih_body: text(combination, "PVR", `Synthetic position wording ${code}.`),
    srih_proposedtitle: `Synthetic position ${code}`, srih_proposedtype: "position-statement",
    srih_authors: [owner.hubUserId], srih_audience: isApprovedPosition ? [] : [owner.hubUserId], srih_submissionnumber: isApprovedPosition ? 1 : 0,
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
    _srih_assessedby_value: owner.hubUserId, srih_assessedon: daysBeforeT(combination.index * 5 + 1),
  }, placement, "opinion"));

  return items;
}

/** The two internal people, one for each scope, who are linked to interactions in the client-side role. */
function createInternalPersonItems(people: readonly RecordPerson[]): PackItem[] {
  return SCOPES.map((scope) => {
    const number = INTERNAL_PERSON_NUMBER[scope];
    const combination = COMBINATIONS.find((candidate) => candidate.scope === scope && candidate.sensitivity === "general")!;
    const owner = ownerFor(combination.scope, people);
    return makeItem("person", number, {
      firstname: "Synth", lastname: `Internal${SCOPE_CODE[scope]}`, fullname: `Synth Internal${SCOPE_CODE[scope]}`, jobtitle: "Client engagement lead",
      emailaddress1: `internal-${SCOPE_CODE[scope].toLowerCase()}@example.invalid`, srih_persontype: "internal", srih_personstatus: "active",
      srih_source: "synthetic pack", srih_verified: true, ...responsibleColumn(owner),
      // FR-022: an internal person is linked to exactly one hub user. The two people use two different seeded users.
      _srih_hubuser_value: owner.hubUserId,
    }, placementFor(combination, people), "general-personal");
  });
}

/** A link between a Network artefact and a Retail-facing person: held for both scopes, seen only by a user who holds both (Q8). */
function createCrossScopeLink(people: readonly RecordPerson[]): PackItem {
  const networkInteraction = COMBINATIONS.find((candidate) => candidate.scope === "network" && candidate.sensitivity === "general")!;
  const retailPerson = COMBINATIONS.find((candidate) => candidate.scope === "retail-facing" && candidate.sensitivity === "general")!;
  return makeItem("link", 13, {
    _srih_person_value: rowId("person", retailPerson.index + 1), _srih_artefact_value: rowId("interaction", networkInteraction.index + 1),
    srih_linktype: "guest", _srih_role_value: POLICY_SETTER_ROLE_ID, srih_rolesource: "user", srih_linkdate: daysBeforeT(1).slice(0, 10),
  }, {
    scope: "network-and-retail-facing", sensitivity: "general", responsiblePersonId: bothScopesOwner(people).hubUserId, dateOffset: -1,
  }, "general");
}

// ---------------------------------------------------------------------------------------------
// F-006 minimum cases (T032; FR-005, FR-020; data-model section 11)

const LEVEL_RANK: Record<Sensitivity, number> = { general: 0, sensitive: 1, restricted: 2 };
const clearedTo = (person: RecordPerson, scope: Scope, level: Sensitivity) => {
  const held = person.clearance[scope];
  return held !== undefined && LEVEL_RANK[held] >= LEVEL_RANK[level];
};

// Number ranges kept clear of the rows above and of the pack's own rows (from 100 up).
const OTHER_RESPONSIBLE_ISSUE_FROM = 21;
const BULK_ISSUE_FROM = 1001;
/** The number of records in the one retail-facing cell a single list request reads: more than 100 (linked log entries). */
export const BULK_READ_RECORD_COUNT = 101;

/** Per (scope, level), an issue whose responsible person is a seeded user who is not an engager (the "another user" case). */
function createOtherResponsibleItems(people: readonly RecordPerson[]): PackItem[] {
  return COMBINATIONS.map((combination) => {
    const other = firstOf(people.filter((person) => !person.roles.includes("engager") && clearedTo(person, combination.scope, "restricted")), `non-engager ${combination.scope} restricted`);
    return makeItem("issue", OTHER_RESPONSIBLE_ISSUE_FROM + combination.index, {
      srih_title: `Synthetic issue held by a colleague ${combination.code}`, srih_issuetype: "issue", srih_status: "open",
      srih_stateofplay: `Synthetic state of play ${combination.code}.`, srih_description: `A synthetic issue another user is responsible for ${combination.code}.`,
      ...responsibleColumn(other),
    }, { ...placementFor(combination, people), responsiblePersonId: other.hubUserId }, "sensitive");
  });
}

/** A second version of the network sensitive position, drafted by a seeded approver (the own-draft case, AM rule own_draft). */
function createApproverDraftItem(people: readonly RecordPerson[]): PackItem {
  const combination = COMBINATIONS.find((candidate) => candidate.scope === "network" && candidate.sensitivity === "sensitive")!;
  const approver = firstOf(people.filter((person) => person.roles.includes("approver") && clearedTo(person, combination.scope, combination.sensitivity)), "approver network sensitive");
  // F-022 (T023): a Draft authored by the seeded approver, who is not the owner; it is the Draft's audience's alone (owner and author).
  const owner = ownerFor(combination.scope, people);
  return makeItem("position-version", COMBINATIONS.length + 1, {
    _srih_position_value: rowId("position", combination.index + 1), srih_versionnumber: 2, srih_status: "draft", srih_locked: false,
    srih_body: `Synthetic position wording, second draft ${combination.code}.`, _srih_submittedby_value: approver.hubUserId,
    srih_proposedtitle: `Synthetic position ${combination.code}`, srih_proposedtype: "position-statement",
    srih_authors: [approver.hubUserId], srih_audience: [...new Set([owner.hubUserId, approver.hubUserId])], srih_submissionnumber: 0,
  }, placementFor(combination, people), "sensitive");
}

/** Two hub-wide records carrying a canary phrase, one sensitive and one restricted, apart from the pack's 40 canaries. */
function createHubWideCanaryItems(people: readonly RecordPerson[]): PackItem[] {
  const owner = bothScopesOwner(people);
  return (["sensitive", "restricted"] as const).map((sensitivity, index) => makeItem("risk", COMBINATIONS.length + 1 + index, {
    srih_title: `Synthetic hub-wide risk ${SENSITIVITY_CODE[sensitivity]}`,
    srih_description: `A synthetic hub-wide risk. CANARY-N2-RSK-HUB-${SENSITIVITY_CODE[sensitivity]}-7F3A is a planted marker.`,
    srih_actions: "Synthetic mitigation, hub-wide.", srih_likelihood: 2, srih_consequence: 3, srih_rating: 6, srih_status: "open",
    srih_escalated: false, ...responsibleColumn(owner),
  }, { scope: "hub-wide", sensitivity, responsiblePersonId: owner.hubUserId, dateOffset: -(index + 2) }, "sensitive"));
}

/** 101 retail-facing general issues: one list request reads more than 100 logged records (linked log entries). */
function createBulkReadItems(people: readonly RecordPerson[]): PackItem[] {
  const combination = COMBINATIONS.find((candidate) => candidate.scope === "retail-facing" && candidate.sensitivity === "general")!;
  const placement = placementFor(combination, people);
  const owner = ownerFor(combination.scope, people);
  return Array.from({ length: BULK_READ_RECORD_COUNT }, (_, index) => makeItem("issue", BULK_ISSUE_FROM + index, {
    srih_title: `Synthetic bulk issue ${String(index + 1).padStart(3, "0")}`, srih_issuetype: "issue", srih_status: "open",
    srih_stateofplay: "Synthetic state of play.", srih_description: "A synthetic issue for a large list read.", ...responsibleColumn(owner),
  }, placement, "sensitive"));
}

/** A network general Document and the link that ties a person to it (the held-move case, data-model section 13). */
function createDocumentItems(people: readonly RecordPerson[]): PackItem[] {
  const combination = COMBINATIONS.find((candidate) => candidate.scope === "network" && candidate.sensitivity === "general")!;
  const placement = placementFor(combination, people);
  const owner = ownerFor(combination.scope, people);
  const document = makeItem("document", 1, {
    srih_title: "Synthetic briefing document NET-G", srih_url: "https://files.example.invalid/synthetic/briefing-net-g",
    srih_documenttype: "briefing", srih_documentdate: daysBeforeT(3).slice(0, 10), ...responsibleColumn(owner),
  }, placement, "general");
  const link = makeItem("link", 14, {
    _srih_person_value: rowId("person", combination.index + 1), _srih_artefact_value: rowId("document", 1), srih_linktype: "mentioned",
    _srih_role_value: POLICY_SETTER_ROLE_ID, srih_rolesource: "user", srih_linkdate: daysBeforeT(3).slice(0, 10),
  }, placement, "general");
  return [document, link];
}

/**
 * Every hub-only record of the pack, in a fixed order. The same inputs always give the same items. The generator
 * passes the seeded users it has just derived and the access setting rows (F-006); a test may pass neither.
 */
export function createHubRecordItems(people: readonly RecordPerson[] = loadedPeople(), accessSettings: readonly AccessSettingRow[] = []): PackItem[] {
  return [
    ...createReferenceItems(people, accessSettings),
    ...COMBINATIONS.flatMap((combination) => createCombinationItems(combination, people)),
    ...createInternalPersonItems(people),
    createCrossScopeLink(people),
    // F-006 (T032): the minimum cases of data-model section 11.
    ...createOtherResponsibleItems(people),
    createApproverDraftItem(people),
    ...createHubWideCanaryItems(people),
    ...createBulkReadItems(people),
    ...createDocumentItems(people),
  ];
}

// F-013 (T008): framework-items.ts adds its rows with the same builders, so they take the same shape as the rows above.
export type { HubKind, Placement };
export {
  makeItem as makeHubRecordItem, ownerFor as recordOwnerFor, referencePlacement as referenceRowPlacement, STAKEHOLDER_GROUP_ID,
  // F-014 (T014): the register's rows point at each other by these identifiers.
  rowId as hubRowId, daysBeforeT as hubDaysBeforeT, bothScopesOwner as recordOwnerOfBothScopes,
};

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

/** F-016 (T012): the row identifier a pack interaction (`INT-007`) has in the records seed, which its links point at. */
export function packInteractionRowId(packItemId: string): string {
  return rowId("interaction", PACK_ROW_OFFSET + numberOf(packItemId));
}

/** The table row for one of the pack's own items routed to SYS-006 (rules R1 and R5): an interaction, a commitment or the records access plant. */
function rowForPackItem(item: PackItem, people: readonly RecordPerson[]): Row | undefined {
  const owner = responsibleColumn(ownerFor(item.scope, people));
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
 * What the records seed needs beyond the pack item (F-006): the seeded users who can be a row's owner, and the
 * seeded users who may see a row, worked out by the generator's answer key (T033). With no `viewersOf`, a seed item
 * keeps the pack item's own viewer list.
 */
export interface RecordsSeedContext {
  people: readonly RecordPerson[];
  viewersOf?: (row: { itemId: string; scope: string; sensitivity: Sensitivity; form: Record<string, unknown> }) => string[];
}

/**
 * Builds the SYS-006 seed item for one routed pack item. The mock decides which seeded hub user may read a row by its
 * own copy of the rule (RS-09); the viewer list the generator writes is the answer key's, for the tests to compare.
 */
export function deriveRecordsSeedItem(item: PackItem, context: RecordsSeedContext = { people: loadedPeople() }): MockSeedItem {
  const row = item.hubRecord ? item.mockSeedForm : rowForPackItem(item, context.people);
  const form = row ?? item.mockSeedForm;
  return {
    itemId: item.itemId,
    scope: item.scope,
    sensitivity: item.sensitivity,
    responsiblePersonId: item.responsiblePersonId ?? ownerFor(item.scope, context.people).hubUserId,
    permittedViewers: context.viewersOf ? context.viewersOf({ itemId: item.itemId, scope: item.scope, sensitivity: item.sensitivity, form }) : [...item.permittedViewers],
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
