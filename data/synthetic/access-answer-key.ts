// The access answer key (T033; FR-021, FR-022, NFR-002, SYN-KEY-06; data-model sections 3, 4, 6 and 11): for every
// seeded hub user, what each action on each kind gives, which records the user sees and which fields come back
// empty, which menu areas they get, the scripted events with their exact log entries, a case for each refusal
// reason, and the user who may and may not see each records access plant.
//
// Written with the generator's OWN copy of the rules, read from the tables of data-model.md. It deliberately does not
// import the hub's access model package: the key is the oracle the hub's code is tested against, so it must not
// share that code (SYN-KEY-04, research R-16). It is read by tests only; no mock and not the hub loads it.
import type { AccessSettingValues } from "./access-settings-seed";
import { rowIdOf } from "./hub-records";
import type { MockSeedItem } from "./seed-access";
import type { SeededHubUserEntry } from "./seeded-users";
import type { Sensitivity } from "./types";

type Action = "view" | "create" | "edit" | "approve" | "export" | "delete";
type KindClass = "business" | "report" | "configuration" | "technical" | "totals";
// F-014 CR-F014-06 adds `unverified-stakeholder`: the data steward's confirm right (approve) on an unverified record.
// F-031 CR-F031-03 adds `recertify`: the data steward's approve right on an organisation, a person or a position, verified or not.
type Qualifier = "none" | "own" | "colleague" | "in-review" | "own-draft" | "owned-stakeholder" | "unverified-stakeholder" | "recertify";
type Receipt = "role" | "action" | "scope" | "sensitivity" | "field";
type TeamScope = "network" | "retail-facing";

export interface ActionOutcome {
  hubUserId: string; action: Action; kind: string; kindClass: KindClass; qualifier: Qualifier;
  expected: "allowed" | "refused"; receipt?: Receipt;
}
export interface RecordVisibility { hubUserId: string; recordId: string; visible: boolean; emptyFields: string[] }
export interface ScriptedEvent { eventId: string; hubUserId: string; operation: string; target: string; logWritable?: boolean }
export interface ExpectedLogEntry {
  eventId: string; action: string; outcome: "allowed" | "refused" | "failed" | "gap"; receipt?: Receipt; recordCount?: number;
  securityEvent: "record.read" | "record.export" | "access.denied" | "permission.change" | "none";
}
export interface AccessPlantKey { plantId: string; visibleTo: string; hiddenFrom: string }

/** data/synthetic/answer-key/access-answer-key.json (contracts/access-answer-key.schema.json). */
export interface AccessAnswerKey {
  packVersion: string;
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: {
    accountCounts: { sim62: number; syn53: number; seeded: number };
    actionOutcomes: ActionOutcome[];
    recordVisibility: RecordVisibility[];
    menuAreas: Array<{ hubUserId: string; areas: string[] }>;
    scriptedEvents: ScriptedEvent[];
    expectedLogEntries: ExpectedLogEntry[];
    refusalCases: Array<{ reason: string; caseId: string }>;
    accessPlants: AccessPlantKey[];
  };
}

// ---------------------------------------------------------------------------------------------
// Data-model section 2: the class of each kind, by Web API entity set (and the two kinds no table holds)

const KIND_CLASS: Record<string, KindClass> = {
  accounts: "business", contacts: "business", srih_interactions: "business", srih_links: "business", srih_issues: "business",
  srih_positions: "business", srih_positionversions: "business", srih_commitments: "business", srih_risks: "business",
  srih_documents: "business", srih_assessments: "business",
  srih_roles: "configuration", srih_settings: "configuration", srih_stakeholdergroups: "configuration",
  // F-014 (T014): the register's owner assignments are business records and its classification values configuration
  // (F-006 data-model section 3, written again here as the key's own reading).
  srih_relationshipassignments: "business", srih_categories: "configuration",
  // F-016: the interaction topics are configuration.
  srih_topics: "configuration",
  // F-034 (CR-01, CR-03, CR-04): the two reference tables are configuration; the success measure results and the
  // whole-hub usage figures (the virtual kind hub-totals) are totals. Weekly activity has no class, so no token holds a right on it.
  srih_interactiontypes: "configuration", srih_ratingvalues: "configuration", srih_measureresults: "totals", "hub-totals": "totals",
  // An AI suggestion is a business record, as the hub's own kind classes have it (F-034's seed holds some, T015).
  srih_aisuggestions: "business",
  // F-023 (CR-F023-02): the rows that hang from a risk are business records, as the risk is.
  srih_riskescalations: "business", srih_escalationevents: "business", srih_riskrelations: "business",
  // F-021 (CR-F021-02): a commitment's history is a business record, as the commitment is.
  srih_commitmenthistories: "business",
  // F-022 (RS-43): an issue and interaction pair is a business record, as the issue is.
  srih_issueinteractions: "business",
  // F-024: a document's links and history are business records, as the document is.
  srih_documentlinks: "business", srih_documenthistories: "business",
  // F-012 job actions are configuration (A-09); the access log is the report; run history is technical (D-CLS).
  "job-action": "configuration", srih_accesslogentry: "report", "run-history": "technical",
};

// F-018 (CR-F018-02 part A, RS-21): the capture tables the records seed holds are business records that their owner
// alone sees. They are kept out of KIND_CLASS, so the key writes visibility rows for them and no action rows: what a
// capture owner may do is checked by F-018's own tests.
// F-015 (CR-F015-03 A, RS-31): a role suggestion is read by the owner of the draft it is about, so it is kept out of the actions too.
// F-031 (RS-21): a digest choice is the same, its user's alone, on the same column `_srih_user_value`.
const OWNER_ONLY_KINDS: ReadonlySet<string> = new Set(["srih_captureitems", "srih_calendaroptins", "srih_calendarreadpoints", "srih_capturerates", "srih_aisuggestions", "srih_digestchoices"]);
// F-035: the feed's rows (activity, follow, mention, noted mark) are business records. Like the capture tables they
// are kept out of KIND_CLASS, so the key writes visibility rows for them and no action rows: the feed's own tests
// (and its answer key) judge who sees which feed entry.
const FEED_KINDS: ReadonlySet<string> = new Set(["srih_activities", "srih_follows", "srih_mentions", "srih_notedmarks"]);
// F-035 CR-F035-02 A (DEC-F035-COORD-05): a follow, a mention and a noted mark are party-only rows. Only the hub users
// the row names see it; this is the generator's own copy of the rule, with the seeded column that names each party.
// A row naming nobody belongs to nobody (fail closed).
const PARTY_COLUMNS: Readonly<Record<string, readonly string[]>> = {
  srih_follows: ["srih_follower"],
  srih_mentions: ["srih_author", "srih_recipient"],
  srih_notedmarks: ["srih_notedby", "srih_itemauthor"],
};
// F-034 (CR-04): weekly activity has no class, so no user token holds any right on a row of it. The key still writes its
// visibility rows, all hidden, so every row of the seed has one for every seeded user.
const NO_RIGHTS_KINDS: ReadonlySet<string> = new Set(["srih_weeklyactivities"]);
const classOf = (kind: string): KindClass | undefined => (OWNER_ONLY_KINDS.has(kind) || FEED_KINDS.has(kind) ? "business" : KIND_CLASS[kind]);

/** The canonical table name of each entity set, as `access.hiddenFields` writes it (`table.field`). */
const FIELD_PREFIX: Record<string, string> = {
  accounts: "organisation", contacts: "person", srih_interactions: "interaction", srih_links: "link", srih_issues: "issue",
  srih_positions: "position", srih_positionversions: "positionVersion", srih_commitments: "commitment", srih_risks: "risk",
  srih_documents: "document", srih_assessments: "assessment", srih_roles: "role", srih_settings: "setting",
  srih_stakeholdergroups: "stakeholderGroup", srih_relationshipassignments: "relationshipAssignment", srih_categories: "category", srih_topics: "topic",
  srih_riskescalations: "riskEscalation", srih_escalationevents: "escalationEvent", srih_riskrelations: "riskRelation",
  // F-018: the capture tables, so a hidden field of one (captureItem.noteText) comes back empty.
  srih_captureitems: "captureItem", srih_calendaroptins: "calendarOptIn", srih_calendarreadpoints: "calendarReadPoint", srih_capturerates: "captureRate",
  srih_commitmenthistories: "commitmentHistory", srih_documentlinks: "documentLink", srih_documenthistories: "documentHistory",
  // F-035: the feed's tables.
  srih_activities: "activity", srih_follows: "follow", srih_mentions: "mention", srih_notedmarks: "notedMark",
  srih_aisuggestions: "aiSuggestion", srih_issueinteractions: "issueInteraction",
};

// ---------------------------------------------------------------------------------------------
// Data-model section 3: what each role grants, as data (one row per grant; a qualifier narrows a grant)

// `notKinds` (F-022 CR-F022-01 C): a grant that covers a class except the kinds listed, as the relationship owner's create does.
interface Grant { action: Action; kindClass: KindClass; qualifier: "none" | "own" | "owned-stakeholder" | "in-review" | "unverified-stakeholder" | "recertify"; kinds?: readonly string[]; notKinds?: readonly string[] }
const grant = (action: Action, kindClass: KindClass, qualifier: Grant["qualifier"] = "none", kinds?: readonly string[], notKinds?: readonly string[]): Grant => ({ action, kindClass, qualifier, kinds, notKinds });
const POSITION_KINDS = ["srih_positions", "srih_positionversions"] as const;

const VIEW_BUSINESS_AND_CONFIGURATION = [grant("view", "business"), grant("view", "configuration")];
const BUSINESS_EDITOR = ["create", "edit", "export", "delete"].map((action) => grant(action as Action, "business"));

const ROLE_GRANTS: Record<string, readonly Grant[]> = {
  engager: [...VIEW_BUSINESS_AND_CONFIGURATION, grant("create", "business", "own"), grant("edit", "business", "own")],
  // F-033 CR-F033-02 E: the engager's export is from an own saved view, and none exists until F-027, so the engager has no export grant.
  // F-016 CR-F016-02 C: an interaction the relationship owner is responsible for (DEC-F016-07); the grant for an
  // interaction linked to a stakeholder they own needs facts a key row cannot hold, so the link cases are F-016's tests.
  // F-022 CR-F022-01 C: a relationship owner creates no position and no position version.
  relationship_owner: [...VIEW_BUSINESS_AND_CONFIGURATION, grant("create", "business", "none", undefined, POSITION_KINDS), grant("edit", "business", "owned-stakeholder", ["accounts", "contacts"]),
    grant("edit", "business", "own", ["srih_interactions"]), grant("export", "business")],
  // F-023 CR-F023-02: the S&E lead's one approve right is escalating or clearing a risk.
  se_lead: [...VIEW_BUSINESS_AND_CONFIGURATION, ...BUSINESS_EDITOR, grant("approve", "business", "none", ["srih_risks"])],
  // F-022 CR-F022-01 B: the approver no longer edits an In review position or version. The approve right is the named approver's:
  // the key's allowed row is the case where the user is named, and a test shapes the record so (recordFor in access-role-matrix).
  approver: [...VIEW_BUSINESS_AND_CONFIGURATION, grant("approve", "business", "none", ["srih_positionversions"]), grant("export", "business")],
  data_steward: [...VIEW_BUSINESS_AND_CONFIGURATION, ...BUSINESS_EDITOR,
    grant("approve", "business", "unverified-stakeholder", ["accounts", "contacts"]),
    // F-031 CR-F031-03: recertify an organisation, a person or a position (never an issue), whatever its verified flag.
    grant("approve", "business", "recertify", ["accounts", "contacts", "srih_positions"])],
  executive: [...VIEW_BUSINESS_AND_CONFIGURATION, grant("export", "business")],
  hub_administrator: [grant("view", "configuration"), grant("view", "technical"), grant("create", "configuration"), grant("edit", "configuration"),
    grant("export", "configuration"), grant("delete", "configuration"),
    // F-034 CR-01: the whole-hub totals are view and create for the hub administrator alone.
    grant("view", "totals"), grant("create", "totals")],
  compliance_reviewer: [grant("view", "report"), grant("view", "configuration"), grant("export", "report")],
  support_admin: [grant("view", "technical"), grant("view", "configuration"), grant("edit", "technical")],
};

const ACTIONS: readonly Action[] = ["view", "create", "edit", "approve", "export", "delete"];

function grantsOf(user: SeededHubUserEntry, action: Action, kind: string): Grant[] {
  const kindClass = classOf(kind);
  return user.roles.flatMap((role) => ROLE_GRANTS[role] ?? [])
    .filter((candidate) => candidate.action === action && candidate.kindClass === kindClass && (!candidate.kinds || candidate.kinds.includes(kind)) && !candidate.notKinds?.includes(kind));
}

/** The rows for one user, action and kind: an allowed row per way it is granted, and the refusal beside a narrowed grant. */
function outcomesFor(user: SeededHubUserEntry, action: Action, kind: string): ActionOutcome[] {
  const base = { hubUserId: user.hubUserId, action, kind, kindClass: KIND_CLASS[kind] };
  const grants = grantsOf(user, action, kind);
  // F-016 CR-F016-02 B: removing an interaction names its kind: a soft delete is the S&E Lead's and an archive the Data
  // Steward's. The `delete` row is the hub's archive, so of the roles that delete business records only the Data Steward
  // holds it on an interaction. The soft delete cases are F-016's tests (access-removal-rights).
  // F-021 CR-F021-02 A: the same holds for a commitment (the soft delete is the lead's, the archive the Data Steward's).
  if (action === "delete" && (kind === "srih_interactions" || kind === "srih_commitments") && grants.length > 0 && !user.roles.includes("data_steward")) {
    return [{ ...base, qualifier: "none", expected: "refused", receipt: "action" }];
  }
  // F-025 CR-F025-01 (AM-17): an assessment is never edited or deleted, and is created only by a current owner of its
  // stakeholder. A key row cannot hold the owner fact, so the key states the refusals (a colleague's stakeholder) and
  // the allowed create cases are F-025's own tests (assessment-access-rules, relationship-record).
  if (kind === "srih_assessments" && grants.length > 0) {
    if (action === "edit" || action === "delete") return [{ ...base, qualifier: "none", expected: "refused", receipt: "action" }];
    if (action === "create") return [{ ...base, qualifier: "colleague", expected: "refused", receipt: "action" }];
  }
  // AM-01: no role refuses everything with receipt role; AM-02: a role without the right refuses with receipt action.
  if (grants.length === 0) return [{ ...base, qualifier: "none", expected: "refused", receipt: user.roles.length === 0 ? "role" : "action" }];
  if (grants.some((candidate) => candidate.qualifier === "none")) {
    const rows: ActionOutcome[] = [{ ...base, qualifier: "none", expected: "allowed" }];
    // AM-03: an approver approving their own draft is refused, whatever the roles grant.
    // Only a position version has an author, so the rule is asked of that kind alone.
    if (action === "approve" && kind === "srih_positionversions") rows.push({ ...base, qualifier: "own-draft", expected: "refused", receipt: "action" });
    return rows;
  }
  const qualifiers = [...new Set(grants.map((candidate) => candidate.qualifier))];
  const holdsRecertify = qualifiers.includes("recertify");
  return qualifiers.flatMap((qualifier): ActionOutcome[] => {
    const allowed: ActionOutcome = { ...base, qualifier, expected: "allowed" };
    // F-031 CR-F031-03: a recertify grant allows the ordinary record too, so there is no refused row beside it, and none
    // beside the confirm grant of a role that also recertifies (the ordinary stakeholder is allowed by the recertify right).
    if (qualifier === "recertify" || (qualifier === "unverified-stakeholder" && holdsRecertify)) return [allowed];
    return [
      allowed,
      // The same action outside the qualifier: a colleague's record, a position that is not in review, or (F-014) a
      // stakeholder that is already verified.
      { ...base, qualifier: qualifier === "in-review" || qualifier === "unverified-stakeholder" ? "none" : "colleague", expected: "refused", receipt: "action" },
    ];
  });
}

// ---------------------------------------------------------------------------------------------
// Data-model section 6: which records a user sees, and which fields come back empty

const LEVELS: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const atLeast = (held: Sensitivity | undefined, required: Sensitivity) => held !== undefined && LEVELS.indexOf(held) >= LEVELS.indexOf(required);

/** The highest per-scope clearance, or `general` for a role holder with no team scope (section 6). */
function hubWideClearanceOf(user: SeededHubUserEntry): Sensitivity {
  return (Object.values(user.clearance) as Sensitivity[]).reduce<Sensitivity>((highest, level) => (atLeast(level, highest) ? level : highest), "general");
}

function isCleared(user: SeededHubUserEntry, scope: string, sensitivity: Sensitivity): boolean {
  if (scope === "hub-wide") return atLeast(hubWideClearanceOf(user), sensitivity);
  if (scope === "network-and-retail-facing") return atLeast(user.clearance.network, sensitivity) && atLeast(user.clearance["retail-facing"], sensitivity);
  if (scope === "network" || scope === "retail-facing") return user.scopes.includes(scope) && atLeast(user.clearance[scope as TeamScope], sensitivity);
  return false;
}

/** A user sees a record when a role gives `view` on its class and the user is cleared to it (AM-01, AM-04). */
function sees(user: SeededHubUserEntry, kind: string, scope: string, sensitivity: Sensitivity): boolean {
  return user.roles.length > 0 && grantsOf(user, "view", kind).length > 0 && isCleared(user, scope, sensitivity);
}

/** The owner of each seeded draft interaction, by id: F-016 CR-F016-02 A, a draft is its owner's alone. */
function draftOwnersOf(records: readonly MockSeedItem[]): Map<string, string> {
  const owners = new Map<string, string>();
  for (const record of records) {
    if (entitySetOfSeed(record) !== "srih_interactions" || record.mockSeedForm.srih_status !== "draft") continue;
    owners.set(String(rowIdOf(record.mockSeedForm)).toLowerCase(), String(record.mockSeedForm._srih_responsibleperson_value ?? "").toLowerCase());
  }
  return owners;
}
const entitySetOfSeed = (record: MockSeedItem) => String(record.mockSeedForm["@srih.entitySet"] ?? "");

/** A draft interaction of someone else, or a link to one. Any other record is not. */
function isOthersDraft(user: SeededHubUserEntry, record: MockSeedItem, draftOwners: ReadonlyMap<string, string>): boolean {
  const kind = entitySetOfSeed(record);
  // F-015 RS-31: a role suggestion of a draft is the owner's alone (its target is `interaction:<id>`).
  const draftId = kind === "srih_interactions" ? String(rowIdOf(record.mockSeedForm)) : kind === "srih_links" ? String(record.mockSeedForm._srih_artefact_value ?? "")
    : kind === "srih_aisuggestions" ? String(record.mockSeedForm.srih_targetrecord ?? "").replace(/^interaction:/, "") : "";
  const owner = draftOwners.get(draftId.toLowerCase());
  return owner !== undefined && owner !== user.hubUserId.toLowerCase();
}

/**
 * F-022 RS-38 (FR-019, FR-033): the audience rule. An open (draft or in review) position version and a never-approved
 * position are seen only by the users in their `srih_audience`; a discarded version is seen by nobody; a person link to a
 * never-approved position follows the position; an issue-interaction row follows its interaction when that is a draft.
 * A version with neither `srih_audience` nor `srih_authors` is not judged (a row of an older seed). The scope, clearance and role rules are
 * judged beside this (`sees`), not here. This is the key's copy of the mock's rule (mocks/record-store/position-audience.ts).
 */
function isOutsideAudience(user: SeededHubUserEntry, record: MockSeedItem, positions: ReadonlyMap<string, MockSeedItem>, draftOwners: ReadonlyMap<string, string>): boolean {
  const me = user.hubUserId.toLowerCase();
  const form = record.mockSeedForm;
  const audienceOf = (row: Record<string, unknown>): string[] | undefined => (Array.isArray(row.srih_audience) ? row.srih_audience.map((id) => String(id).toLowerCase()) : undefined);
  const outsideNeverApproved = (position: Record<string, unknown>): boolean => {
    const audience = audienceOf(position);
    // A never-approved position with no audience is seen by nobody (fail closed, pr feedback 5, ruling 6).
    return position.srih_status === "never-approved" && !(audience ?? []).includes(me);
  };
  const kind = entitySetOfSeed(record);
  if (kind === "srih_positionversions") {
    if (form.srih_status === "discarded") return true;
    const audience = audienceOf(form);
    const isF022Version = audience !== undefined || Array.isArray(form.srih_authors);
    return (form.srih_status === "draft" || form.srih_status === "in-review") && isF022Version && !(audience ?? []).includes(me);
  }
  if (kind === "srih_positions") return outsideNeverApproved(form);
  if (kind === "srih_links") {
    const position = positions.get(String(form._srih_artefact_value ?? "").toLowerCase());
    return position !== undefined && outsideNeverApproved(position.mockSeedForm);
  }
  if (kind === "srih_issueinteractions") {
    const owner = draftOwners.get(String(form._srih_interaction_value ?? "").toLowerCase());
    return owner !== undefined && owner !== me;
  }
  return false;
}

/** A capture record of someone else. A record of any other table is not. */
function isOthersCapture(user: SeededHubUserEntry, record: MockSeedItem): boolean {
  // A role suggestion has no user of its own: it follows its draft (isOthersDraft), not this rule.
  if (!OWNER_ONLY_KINDS.has(entitySetOfSeed(record)) || entitySetOfSeed(record) === "srih_aisuggestions") return false;
  return String(record.mockSeedForm._srih_user_value ?? "").toLowerCase() !== user.hubUserId.toLowerCase();
}

/** A follow, mention or noted mark that does not name this user. A record of any other table is not. */
function isNotAPartyTo(user: SeededHubUserEntry, record: MockSeedItem): boolean {
  const columns = PARTY_COLUMNS[entitySetOfSeed(record)];
  if (columns === undefined) return false;
  return !columns.some((column) => String(record.mockSeedForm[column] ?? "").toLowerCase() === user.hubUserId.toLowerCase());
}

function visibilityRows(users: readonly SeededHubUserEntry[], records: readonly MockSeedItem[], settings: AccessSettingValues): RecordVisibility[] {
  const draftOwners = draftOwnersOf(records);
  const positions = new Map(records.filter((record) => entitySetOfSeed(record) === "srih_positions").map((record) => [String(rowIdOf(record.mockSeedForm)).toLowerCase(), record]));
  return records.flatMap((record) => {
    const recordId = rowIdOf(record.mockSeedForm);
    const kind = String(record.mockSeedForm["@srih.entitySet"] ?? "");
    if (!recordId || (!classOf(kind) && !NO_RIGHTS_KINDS.has(kind))) return [];
    const hidden = settings["access.hiddenFields"].filter((field) => field.startsWith(`${FIELD_PREFIX[kind]}.`));
    return users.map((user) => {
      // F-016 CR-F016-02 A: a seeded draft interaction, and a link to one, is seen by its owner alone.
      const visible = sees(user, kind, record.scope, record.sensitivity) && !isOthersDraft(user, record, draftOwners) && !isOthersCapture(user, record)
        && !isNotAPartyTo(user, record) && !isOutsideAudience(user, record, positions, draftOwners);
      // AM-05: a user without the column profile gets the hidden fields empty; a record not seen returns no field.
      return { hubUserId: user.hubUserId, recordId, visible, emptyFields: visible && !user.holdsColumnProfile ? hidden : [] };
    });
  });
}

// ---------------------------------------------------------------------------------------------
// Data-model section 4: menu areas

const BUSINESS_AREAS = ["home", "capture-inbox", "stakeholders", "person", "organisation", "interaction", "timeline", "commitments", "issues",
  "positions", "risks", "accountability", "priority-map", "dashboards", "briefing-pack", "ask", "data-quality", "migration-review", "activity-feed", "policy-watch"];

function areasOf(user: SeededHubUserEntry): string[] {
  if (user.roles.length === 0) return [];
  const holds = (action: Action, kindClass: KindClass) => user.roles.some((role) => (ROLE_GRANTS[role] ?? []).some((candidate) => candidate.action === action && candidate.kindClass === kindClass));
  return [
    ...(holds("view", "business") ? BUSINESS_AREAS : []),
    "profile",
    ...(holds("edit", "configuration") ? ["admin"] : []),
    ...(holds("view", "report") ? ["access-log"] : []),
    ...(holds("view", "technical") ? ["operations"] : []),
  ];
}

// ---------------------------------------------------------------------------------------------
// Scripted events (Story 4 scenario 6) and their exact log entries (data-model section 8)

const byId = (first: SeededHubUserEntry, second: SeededHubUserEntry) => first.hubUserId.localeCompare(second.hubUserId);

function firstUser(users: readonly SeededHubUserEntry[], need: string, test: (user: SeededHubUserEntry) => boolean): SeededHubUserEntry {
  const [found] = users.filter(test).sort(byId);
  if (!found) throw new Error(`access-answer-key-no-user ${need}`);
  return found;
}

function firstRecord(records: readonly MockSeedItem[], need: string, test: (record: MockSeedItem) => boolean): MockSeedItem {
  const found = records.find(test);
  if (!found) throw new Error(`access-answer-key-no-record ${need}`);
  return found;
}

const entitySetOf = (record: MockSeedItem) => String(record.mockSeedForm["@srih.entitySet"] ?? "");
const targetOf = (record: MockSeedItem) => `${entitySetOf(record)}(${rowIdOf(record.mockSeedForm)})`;
const holdsOnly = (user: SeededHubUserEntry, scope: TeamScope) => user.scopes.length === 1 && user.scopes[0] === scope;
const isEngagerOnly = (user: SeededHubUserEntry) => user.roles.length === 1 && user.roles[0] === "engager";

/** The number of ids one list request reads in the large-read event: more than 100, so the entry is split in two. */
const BULK_READ_IDS = 101;
/** The statecode of an archived row. */
const ARCHIVED = 1;
const BULK_ISSUE_TITLE = /^Synthetic bulk issue /;

function scriptedEventsOf(users: readonly SeededHubUserEntry[], records: readonly MockSeedItem[], noHubGroupIds: ReadonlySet<string>) {
  const interactionIn = (scope: string, sensitivity: Sensitivity) => firstRecord(records, `interaction ${scope} ${sensitivity}`,
    // Confirmed only: another user's draft is missing to the reader whatever its scope (F-016 CR-F016-02 A).
    (record) => entitySetOf(record) === "srih_interactions" && record.scope === scope && record.sensitivity === sensitivity && record.mockSeedForm.srih_status !== "draft");
  const noHubGroup = firstUser(users, "no hub group", (user) => noHubGroupIds.has(user.hubUserId));
  const networkRestricted = firstUser(users, "engager network restricted", (user) => isEngagerOnly(user) && user.clearance.network === "restricted");
  const networkGeneral = firstUser(users, "engager network general", (user) => isEngagerOnly(user) && holdsOnly(user, "network") && user.clearance.network === "general");
  const retailEngager = firstUser(users, "engager retail-facing", (user) => isEngagerOnly(user) && holdsOnly(user, "retail-facing"));
  const draft = firstRecord(records, "approver's draft", (record) => entitySetOf(record) === "srih_positionversions" && record.mockSeedForm._srih_submittedby_value !== undefined);
  const drafter = firstUser(users, "drafting approver", (user) => user.hubUserId === draft.mockSeedForm._srih_submittedby_value);
  const lead = firstUser(users, "se_lead both scopes", (user) => user.roles.includes("se_lead") && user.clearance.network === "restricted" && user.clearance["retail-facing"] === "restricted");
  const administrator = firstUser(users, "hub administrator", (user) => user.roles.includes("hub_administrator"));
  const reviewer = firstUser(users, "compliance reviewer", (user) => user.roles.includes("compliance_reviewer"));
  // The person linked to the Document: its scope change holds a move for the Document (data-model sections 11, 13).
  const documentLink = firstRecord(records, "link to a document", (record) => entitySetOf(record) === "srih_links"
    && records.some((other) => entitySetOf(other) === "srih_documents" && rowIdOf(other.mockSeedForm) === record.mockSeedForm._srih_artefact_value));
  const linkedPerson = firstRecord(records, "person linked to a document", (record) => entitySetOf(record) === "contacts" && rowIdOf(record.mockSeedForm) === documentLink.mockSeedForm._srih_person_value);
  const bulkIssues = records.filter((record) => entitySetOf(record) === "srih_issues" && BULK_ISSUE_TITLE.test(String(record.mockSeedForm.srih_title ?? "")));
  if (bulkIssues.length !== BULK_READ_IDS) throw new Error(`access-answer-key-bulk-issues ${bulkIssues.length}`);
  // The large read is the issue change feed from just before the first bulk issue, so it also returns the retail-facing
  // issues the pack adds after the bulk ones that this reader may open: the F-050 trust-strip issues (pack 2.7.0) and
  // F-026's accountability issue (pack 2.18.0), whatever their titles. An archived issue comes back only as a "changed"
  // notice, not a record read, so it is not counted.
  const afterBulk = records.slice(records.lastIndexOf(bulkIssues[bulkIssues.length - 1]) + 1);
  const laterIssuesRead = afterBulk.filter((record) => entitySetOf(record) === "srih_issues" && record.scope === "retail-facing"
    && record.mockSeedForm.statecode !== ARCHIVED
    && sees(retailEngager, "srih_issues", String(record.scope), record.sensitivity as Sensitivity)).length;
  const bulkReadIds = BULK_READ_IDS + laterIssuesRead;

  const events: ScriptedEvent[] = [];
  const entries: ExpectedLogEntry[] = [];
  const add = (event: Omit<ScriptedEvent, "eventId">, ...logged: Array<Omit<ExpectedLogEntry, "eventId">>) => {
    const eventId = `EV-${String(events.length + 1).padStart(3, "0")}`;
    events.push({ eventId, ...event });
    entries.push(...logged.map((entry) => ({ eventId, ...entry })));
    return eventId;
  };
  const refusedRead = (receipt: Receipt) => ({ action: "read", outcome: "refused" as const, receipt, recordCount: 0, securityEvent: "access.denied" as const });

  const cases: Record<string, string> = {};
  cases.no_role = add({ hubUserId: noHubGroup.hubUserId, operation: "read", target: targetOf(interactionIn("network", "general")) }, refusedRead("role"));
  add({ hubUserId: networkRestricted.hubUserId, operation: "read", target: targetOf(interactionIn("network", "restricted")) },
    { action: "read", outcome: "allowed", receipt: "sensitivity", recordCount: 1, securityEvent: "record.read" });
  cases.out_of_scope = add({ hubUserId: networkGeneral.hubUserId, operation: "read", target: targetOf(interactionIn("retail-facing", "general")) }, refusedRead("scope"));
  cases.below_clearance = add({ hubUserId: networkGeneral.hubUserId, operation: "read", target: targetOf(interactionIn("network", "restricted")) }, refusedRead("scope"));
  // A read of more than 100 ids in one request: two linked entries (100 and the rest), each carrying the total count (FR-018).
  const bulkRead = { action: "read", outcome: "allowed" as const, receipt: "scope" as const, recordCount: bulkReadIds, securityEvent: "record.read" as const };
  add({ hubUserId: retailEngager.hubUserId, operation: "read", target: `srih_issues: ${bulkReadIds} ids in one request` }, bulkRead, bulkRead);
  cases.own_draft = add({ hubUserId: drafter.hubUserId, operation: "edit", target: `${targetOf(draft)} approve` },
    { action: "approve", outcome: "refused", receipt: "action", recordCount: 0, securityEvent: "access.denied" });
  add({ hubUserId: lead.hubUserId, operation: "scope-change", target: `${targetOf(linkedPerson)} to retail-facing` },
    { action: "scope-change", outcome: "allowed", receipt: "action", securityEvent: "permission.change" });
  cases.scope_change_refused = add({ hubUserId: networkRestricted.hubUserId, operation: "scope-change", target: `${targetOf(linkedPerson)} to retail-facing` },
    { action: "scope-change", outcome: "refused", receipt: "action", securityEvent: "access.denied" });
  add({ hubUserId: administrator.hubUserId, operation: "settings-change", target: "srih_settings access.ringFencedScopes" },
    { action: "settings-change", outcome: "allowed", receipt: "action", securityEvent: "permission.change" });
  add({ hubUserId: reviewer.hubUserId, operation: "log-read", target: `srih_accesslogentry for ${targetOf(interactionIn("network", "restricted"))}` },
    { action: "log-read", outcome: "allowed", receipt: "role", securityEvent: "none" });
  // A log that cannot be written fails the read: no decision is made, so the entry has no receipt (FR-017).
  const unwritable = { hubUserId: networkRestricted.hubUserId, operation: "read", target: targetOf(interactionIn("network", "sensitive")), logWritable: false };
  cases.log_not_writable = add(unwritable, { action: "read", outcome: "failed", recordCount: 0, securityEvent: "none" });
  cases.not_found = add({ hubUserId: networkRestricted.hubUserId, operation: "read", target: "srih_interactions(an id no record holds)" }, refusedRead("scope"));
  return { events, entries, cases, executive: users.find((user) => user.roles.length === 1 && user.roles[0] === "executive") };
}

// ---------------------------------------------------------------------------------------------
// The key

export interface AccessAnswerKeyInputs {
  packVersion: string;
  users: readonly SeededHubUserEntry[];
  /** The hub user ids of the identity seed's `no_hub_group` accounts (the no-role refusal case). */
  noHubGroupUserIds: readonly string[];
  accountCounts: { sim62: number; syn53: number; seeded: number };
  settings: AccessSettingValues;
  /** The records seed's rows (sys-006), fault fixtures included; they are left out here. */
  records: readonly MockSeedItem[];
  /** The pack's CON-08 access plants (plant id and the item id that carries it). */
  recordsPlants: ReadonlyArray<{ plantId: string; itemId: string }>;
}

export function createAccessAnswerKey(inputs: AccessAnswerKeyInputs): AccessAnswerKey {
  const { users, settings } = inputs;
  const records = inputs.records.filter((record) => !record.itemId.startsWith("FAULT-"));
  const kinds = Object.keys(KIND_CLASS);
  const actionOutcomes = users.flatMap((user) => ACTIONS.flatMap((action) => kinds.flatMap((kind) => outcomesFor(user, action, kind))));
  const recordVisibility = visibilityRows(users, records, settings);
  const scripted = scriptedEventsOf(users, records, new Set(inputs.noHubGroupUserIds));

  const visibilityOf = new Map(recordVisibility.map((row) => [`${row.hubUserId}|${row.recordId}`, row.visible]));
  const sortedUsers = [...users].sort(byId);
  const accessPlants = inputs.recordsPlants.map((plant) => {
    const record = firstRecord(records, `plant ${plant.plantId}`, (candidate) => candidate.itemId === plant.itemId);
    const recordId = rowIdOf(record.mockSeedForm);
    const visibleTo = sortedUsers.find((user) => visibilityOf.get(`${user.hubUserId}|${recordId}`) === true);
    // A role holder who may not see it, so the plant tests the scope or clearance step and not just "no role".
    const hiddenFrom = sortedUsers.find((user) => user.roles.length > 0 && visibilityOf.get(`${user.hubUserId}|${recordId}`) === false);
    if (!visibleTo || !hiddenFrom) throw new Error(`access-answer-key-plant ${plant.plantId}`);
    return { plantId: plant.plantId, visibleTo: visibleTo.hubUserId, hiddenFrom: hiddenFrom.hubUserId };
  });

  const withoutProfile = firstUser(users, "user without the column profile", (user) => user.roles.length > 0 && !user.holdsColumnProfile && user.scopes.length > 0);
  const refusalCases = [
    { reason: "no_role", caseId: scripted.cases.no_role },
    { reason: "action_not_allowed", caseId: "AO:executive edit srih_interactions" },
    { reason: "own_draft", caseId: scripted.cases.own_draft },
    { reason: "out_of_scope", caseId: scripted.cases.out_of_scope },
    { reason: "below_clearance", caseId: scripted.cases.below_clearance },
    { reason: "not_found", caseId: scripted.cases.not_found },
    { reason: "hidden_field", caseId: `RV:${withoutProfile.personaKey} assessment.comment`.slice(0, 40) },
    { reason: "settings_unusable", caseId: "SET:no owning team network restricted" },
    { reason: "log_not_writable", caseId: scripted.cases.log_not_writable },
    { reason: "scope_change_refused", caseId: scripted.cases.scope_change_refused },
    { reason: "self_grant_refused", caseId: "SET:administrator maps own group" },
  ];
  if (!scripted.executive) throw new Error("access-answer-key-no-user executive alone");

  return {
    packVersion: inputs.packVersion,
    seededHubUsers: [...users],
    accessExpectations: {
      accountCounts: { ...inputs.accountCounts },
      actionOutcomes,
      recordVisibility,
      menuAreas: users.map((user) => ({ hubUserId: user.hubUserId, areas: areasOf(user) })),
      scriptedEvents: scripted.events,
      expectedLogEntries: scripted.entries,
      refusalCases,
      accessPlants,
    },
  };
}

/** The pack's plants with each records plant (CON-08) re-pointed to the seeded users the key names (FR-022). */
// F-014 (T014): the register answer key judges each seeded user's view of the register with this same rule.
export { sees as userSeesRecord };
// F-042: the reference database's rows have no record kind, so the key asks only whether the user is cleared to a scope and level.
export { isCleared as userIsCleared };

/**
 * F-016 (T011): whether the user's roles grant an action on a kind of record. `own` says the user is the record's
 * responsible person, which is what an "own" grant needs. Seeing the record is a separate question (`userSeesRecord`).
 */
export function userMayAct(user: SeededHubUserEntry, action: Action, kind: string, own: boolean): boolean {
  return grantsOf(user, action, kind).some((candidate) => candidate.qualifier === "none" || (candidate.qualifier === "own" && own));
}

export function repointRecordsPlants<T extends { plantId: string; visibleTo: string; hiddenFrom: string }>(plants: readonly T[], keyed: readonly AccessPlantKey[]): T[] {
  return plants.map((plant) => {
    const entry = keyed.find((candidate) => candidate.plantId === plant.plantId);
    return entry ? { ...plant, visibleTo: entry.visibleTo, hiddenFrom: entry.hiddenFrom } : plant;
  });
}
