// The record rules of the records mock that judge a write (FR-003, FR-014 to FR-017, FR-023, FR-025, FR-026,
// FR-032, FR-043). RS-01 to RS-08, RS-11, RS-12, RS-13 and F-006's RS-15 are here; RS-09 and RS-10 are the access rules in
// access-rules.ts. A rule that refuses answers 400 with `SRIH:<rule>:<column>` at the start of the message,
// as the real store's rule does (ADR-001), so the connector can name the field. A copy of the real rules:
// early warning, not proof (NFR-INT-11).
import {
  defaultInteractionTypes, entitySetOfTable, isReadOnlyColumn, recordStoreContract, requiredOnCreate, schemaNameOfEntitySet,
  scopeOptionOf, scopeRuleOf, sensitivityOptionOf,
} from "./columns";
import { etagOf, findVisibleRow, headerText, type OperationContext } from "./operation-context";
import { owningTeamOf } from "./owning-team";
import { isF022Row } from "./position-audience";
import { loadMergedOpenApiContract, type OpenApiContract } from "../../connectors/shared/openapi-contract";
import { badRequestReply, forbiddenReply, preconditionFailedReply, type Reply } from "./reply";
import { accessOf, ARCHIVED_STATE, type ColumnValues, type StoredRow } from "./store";

const ACTIVE_STATE = 0;
const SENSITIVITY_ORDER = ["general", "sensitive", "restricted"];
const BIND_SUFFIX = "@odata.bind";
const ADDRESS = /^\/([a-z_]+)\(([0-9a-f-]{36})\)$/;
const SETTING_INTERNAL_ONLY_TYPES = "interaction.internalOnlyTypes";
const SETTING_INTERACTION_TYPES = "interaction.types";

// Where a child names its parent: the lookup column, or for an AI suggestion the text `<table>:<id>`.
// Also read by the scope-change action (RS-14), which re-sets a record's children.
export const PARENT_COLUMN: Record<string, string> = {
  srih_positionversions: "srih_position@odata.bind",
  // F-022 CR-F022-11 (RS-44): a return reason takes its position's scope and level, and moves with it.
  srih_positionreturns: "srih_position@odata.bind",
  srih_briefingsources: "srih_briefingpack@odata.bind",
  srih_migrationrows: "srih_migrationbatch@odata.bind",
  srih_relationshipassignments: "srih_stakeholder@odata.bind",
  srih_assessments: "srih_stakeholder@odata.bind",
  srih_aisuggestions: "srih_targetrecord",
  // F-023: without these a child row is saved with no scope, and the scope change does not move it with its risk.
  srih_riskescalations: "srih_risk@odata.bind",
  srih_escalationevents: "srih_risk@odata.bind",
  srih_riskrelations: "srih_risk@odata.bind",
  // F-021: a history row takes its commitment's scope and level, and the scope change moves it with the commitment.
  srih_commitmenthistories: "srih_commitment@odata.bind",
  // F-024: a document's link and history rows take its scope and level, and the scope change moves them with it.
  srih_documentlinks: "srih_document@odata.bind",
  srih_documenthistories: "srih_document@odata.bind",
  // F-033: a proposal takes its session's scope and level.
  srih_sessionproposals: "srih_knowledgesession@odata.bind",
  // F-035: a row names its record by a table and an id (two plain columns), so the parent is read from the pair.
  srih_activities: "srih_record",
  srih_follows: "srih_record",
  srih_mentions: "srih_record",
  srih_notedmarks: "srih_record",
  // F-032 (RS-47, RS-50): a notification takes its record's scope and level, and the scope change moves it with the record.
  srih_notifications: "srih_record",
  // F-045 (RS-56): a receipt takes its watch item's scope and level.
  srih_watchreceipts: "srih_watchitem@odata.bind",
};

// F-035: the column holding the record's table, beside the `srih_record` id column.
const RECORD_TABLE_COLUMN = "srih_recordtable";

export interface RuleOutcome {
  /** Set when a rule refused the write. */
  refusal?: Reply;
  /** The body to save, with the values the store fills in. */
  body: ColumnValues;
}

/** The message the connector reads: the rule, then the column that broke it. */
export function ruleRefusal(ruleId: string, column: string, explanation: string): Reply {
  return badRequestReply(`SRIH:${ruleId}:${column} ${explanation}`);
}

interface Target {
  entitySet: string;
  id: string;
}

export function targetOf(value: unknown): Target | undefined {
  const match = typeof value === "string" ? ADDRESS.exec(value) : null;
  return match ? { entitySet: match[1], id: match[2] } : undefined;
}

// The parent of a child record, from the lookup or the `<table>:<id>` text the child carries.
function parentTarget(entitySet: string, body: ColumnValues): Target | undefined {
  const column = PARENT_COLUMN[entitySet];
  if (!column) return undefined;
  if (column === "srih_targetrecord") {
    const [table, id] = String(body[column] ?? "").split(":");
    const parentSet = table ? entitySetOfTable(table) : undefined;
    return parentSet && id ? { entitySet: parentSet, id } : undefined;
  }
  if (column === "srih_record") {
    const parentSet = entitySetOfTable(String(body[RECORD_TABLE_COLUMN] ?? ""));
    const id = String(body[column] ?? "").toLowerCase();
    return parentSet && id ? { entitySet: parentSet, id } : undefined;
  }
  return targetOf(body[column]);
}

// ----- RS-11, RS-12, RS-13: judging a change to a record that exists -----

/**
 * RS-11: a change that carries an out-of-date version is refused with 412 and the earlier change stays.
 * A change that sends no version is not judged here (a create sends none).
 */
export function checkVersion(context: OperationContext, row: StoredRow): Reply | undefined {
  const sentVersion = headerText(context.headers["if-match"]);
  if (sentVersion !== undefined && sentVersion !== etagOf(row)) {
    return preconditionFailedReply("The version of the record has changed.");
  }
  return undefined;
}

/** The tables whose rows carry a `removal`, so a removed row of one is restored by a change that clears it. */
const RESTORABLE_ENTITY_SETS: readonly string[] = ["srih_interactions", "srih_commitments"];

/**
 * RS-12: an archived record is never restored, from any writer, with one exception (F-016 CR-F016-01 part B, FR-035;
 * F-021 CR-F021-01 part D, FR-011): an interaction or a commitment that holds a `removal` is restored by one change that
 * sets it active and clears `removal`.
 */
export function checkNoRestore(row: StoredRow, body: ColumnValues): Reply | undefined {
  if (row.columns.statecode === ARCHIVED_STATE && body.statecode === ACTIVE_STATE) {
    const isRemovedRow = RESTORABLE_ENTITY_SETS.includes(row.entitySet) && Boolean(row.columns.srih_removal);
    if (isRemovedRow && body.srih_removal === null) return undefined;
    return ruleRefusal("RS-12", "statecode", "An archived record is not restored.");
  }
  return undefined;
}

/** RS-13: scope and sensitivity are fixed when the record is created, whoever writes. */
export function checkNoScopeChange(row: StoredRow, body: ColumnValues): Reply | undefined {
  for (const column of ["srih_scope", "srih_sensitivity"]) {
    if (column in body && body[column] !== row.columns[column]) {
      return ruleRefusal("RS-13", column, "Scope and sensitivity cannot change after the record is created.");
    }
  }
  return undefined;
}

// ----- RS-08 and RS-06 (values): the shape of what was sent -----

// RS-08: a column the table does not declare, or one the store sets, is refused. RS-06: a value that is not
// of the column's type, size or list is refused. Both read the contract, so the mock keeps no list of its own.
export function checkShape(entitySet: string, body: ColumnValues): Reply | undefined {
  const storeSet = Object.keys(body).find((column) => isReadOnlyColumn(entitySet, column));
  if (storeSet) return ruleRefusal("RS-08", storeSet, "The store sets this column; it cannot be written.");
  const problems = recordStoreContract().validateDetailed(schemaNameOfEntitySet(entitySet) as string, body);
  const undeclared = problems.find((problem) => problem.keyword === "unevaluatedProperties");
  if (undeclared) return ruleRefusal("RS-08", undeclared.property, "The table has no such column.");
  const wrongValue = problems[0];
  return wrongValue ? ruleRefusal("RS-06", wrongValue.property, `The value is not accepted (${wrongValue.keyword}).`) : undefined;
}

// ----- RS-20: the risk rating (F-023) -----

/**
 * RS-20: the store works out a risk's rating from the likelihood and consequence the row will hold after the save, as
 * the real store's calculated column does. A written rating is already refused by RS-08.
 */
export function withRiskRating(entitySet: string, body: ColumnValues, stored: ColumnValues = {}): ColumnValues {
  if (entitySet !== "srih_risks" || !("srih_likelihood" in body || "srih_consequence" in body)) return body;
  const likelihood = body.srih_likelihood ?? stored.srih_likelihood;
  const consequence = body.srih_consequence ?? stored.srih_consequence;
  const rating = typeof likelihood === "number" && typeof consequence === "number" ? likelihood * consequence : null;
  return { ...body, srih_rating: rating };
}

// ----- RS-25, RS-26: a document's parent and its links (F-024) -----

const DOCUMENT_PARENT_COLUMNS = ["srih_parenttable", "srih_parentrecord"];
/** The entity set of each table a document can be linked to (the `linkedTable` words of data-model section 2). */
const LINKED_TABLE_SET: Record<string, string> = {
  account: "accounts", srih_interaction: "srih_interactions", srih_commitment: "srih_commitments",
  srih_risk: "srih_risks", srih_issue: "srih_issues", srih_position: "srih_positions",
};

/** RS-25: the record a document is stored with is set at create and never changed. */
function checkDocumentParentUnchanged(row: StoredRow, body: ColumnValues): Reply | undefined {
  if (row.entitySet !== "srih_documents") return undefined;
  const changed = DOCUMENT_PARENT_COLUMNS.find((column) => body[column] !== undefined && body[column] !== row.columns[column]);
  return changed ? ruleRefusal("RS-25", changed, "The record a document is stored with is set when it is created and never changed.") : undefined;
}

/**
 * RS-26: a link to a record is made only when the record has the document's scope and level (store copy of the rule
 * of the backend; early warning only). `filled` already carries the document's scope and level from RS-02.
 */
function checkDocumentLinkAccess(context: OperationContext, entitySet: string, filled: ColumnValues): Reply | undefined {
  if (entitySet !== "srih_documentlinks") return undefined;
  const linkedSet = LINKED_TABLE_SET[String(filled.srih_linkedtable)];
  const linked = linkedSet ? findVisibleRow(context, linkedSet, String(filled.srih_linkedrecord)) : undefined;
  if (!linked) return ruleRefusal("RS-26", "srih_linkedrecord", "The record to link does not exist.");
  const access = accessOf(linked);
  const wanted = optionsOf(String(access.scope), String(access.sensitivity));
  const same = filled.srih_scope === wanted.srih_scope && filled.srih_sensitivity === wanted.srih_sensitivity;
  return same ? undefined : ruleRefusal("RS-26", "srih_linkedrecord", "The record to link must have the same scope and level as the document.");
}

// ----- RS-01, RS-02, RS-03: scope and sensitivity at creation -----

const optionsOf = (scope: string, sensitivity: string): ColumnValues => ({
  srih_scope: scopeOptionOf(scope), srih_sensitivity: sensitivityOptionOf(sensitivity),
});

// What a link between two records spans: the shared scope, or both scopes when they differ (decision Q8).
// Exported with stricterOf for the scope-change action, which re-sets each link by this rule (RS-03 within RS-14).
export function sharedScope(first: string, second: string): string {
  if (first === second) return first;
  if (first === "hub-wide") return second;
  if (second === "hub-wide") return first;
  return "network-and-retail-facing";
}

export function stricterOf(first: string, second: string): string {
  return SENSITIVITY_ORDER.indexOf(first) >= SENSITIVITY_ORDER.indexOf(second) ? first : second;
}

/**
 * The two ends a pair row spans, each as the column that names it and the row it points at. A link spans its person and
 * artefact; F-022's relation spans an issue and an interaction; F-045's watch link spans a watch item and an issue, and a
 * watch decision spans a watch item and its target, which is a person or an issue by `srih_targetkind` (a plain id, not a bind).
 */
function pairEnds(rule: string, entitySet: string, body: ColumnValues): Array<{ column: string; target: Target | undefined }> {
  if (rule === "link-stricter") return ["srih_person@odata.bind", "srih_artefact@odata.bind"].map((column) => ({ column, target: targetOf(body[column]) }));
  if (entitySet === "srih_watchitemissues") return ["srih_watchitem@odata.bind", "srih_issue@odata.bind"].map((column) => ({ column, target: targetOf(body[column]) }));
  if (entitySet === "srih_watchdecisions") {
    const targetSet = body.srih_targetkind === "person" ? "contacts" : body.srih_targetkind === "issue" ? "srih_issues" : undefined;
    const id = typeof body.srih_target === "string" ? body.srih_target.toLowerCase() : undefined;
    return [
      { column: "srih_watchitem@odata.bind", target: targetOf(body["srih_watchitem@odata.bind"]) },
      { column: "srih_target", target: targetSet && id ? { entitySet: targetSet, id } : undefined },
    ];
  }
  return ["srih_issue@odata.bind", "srih_interaction@odata.bind"].map((column) => ({ column, target: targetOf(body[column]) }));
}

// The values a record must take, or a refusal when the rule needs a parent the writer cannot find.
function expectedAccess(context: OperationContext, entitySet: string, body: ColumnValues, ruleId: string): { scope: string; sensitivity: string } | Reply | undefined {
  const rule = scopeRuleOf(entitySet);
  if (rule === "reference") return { scope: "hub-wide", sensitivity: "general" };
  // F-008's four tables: only a user cleared to restricted reads them (CR-F008-03; the compliance reviewer reads).
  if (rule === "security") return { scope: "hub-wide", sensitivity: "restricted" };
  // F-022 (RS-43): an issue-interaction row spans its issue and its interaction as a link spans its person and its artefact.
  if (rule === "link-stricter" || rule.startsWith("pair-stricter")) {
    const parents = pairEnds(rule, entitySet, body);
    if (parents.some((parent) => !parent.target)) return undefined;
    const rows = parents.map((parent) => ({ column: parent.column, row: findVisibleRow(context, parent.target!.entitySet, parent.target!.id) }));
    const missing = rows.find((entry) => !entry.row);
    if (missing) return ruleRefusal(ruleId, missing.column, "The record to link does not exist.");
    const [person, artefact] = rows.map((entry) => accessOf(entry.row as StoredRow));
    return {
      scope: sharedScope(person.scope as string, artefact.scope as string),
      sensitivity: stricterOf(person.sensitivity as string, artefact.sensitivity as string),
    };
  }
  if (rule.startsWith("suggestion-stricter")) return suggestionAccess(context, body, ruleId);
  const parent = parentTarget(entitySet, body);
  if (!parent) return undefined;
  const parentRow = findVisibleRow(context, parent.entitySet, parent.id);
  if (!parentRow) return ruleRefusal(ruleId, PARENT_COLUMN[entitySet], "The parent record does not exist.");
  const access = accessOf(parentRow);
  return { scope: access.scope as string, sensitivity: access.sensitivity as string };
}

// ----- RS-31 (F-015): a role suggestion is as strict as the record it is about and the person it names -----

const SUGGESTIONS = "srih_aisuggestions";
const SUGGESTED_PERSON_BIND = "srih_suggestedperson@odata.bind";
const SUGGESTED_PERSON_READ = "_srih_suggestedperson_value";
/** The columns that record what the user did with a suggestion; once `action` is set they never change. */
const SUGGESTION_OUTCOME_COLUMNS = ["srih_action", "srih_user@odata.bind", "srih_time"];

/**
 * The scope and level a suggestion takes: those of its target record, and, when it names a person, the stricter of the
 * two ends (the shared scope, or both scopes when they differ; the higher level). Why: a user who may not open the
 * person must not learn from the suggestion that the person was suggested (ADR-F015-04). Without a person (a suggestion
 * for another field) it follows its target alone, as every other child does.
 */
function suggestionAccess(context: OperationContext, body: ColumnValues, ruleId: string): { scope: string; sensitivity: string } | Reply | undefined {
  const parent = parentTarget(SUGGESTIONS, body);
  if (!parent) return undefined;
  const parentRow = findVisibleRow(context, parent.entitySet, parent.id);
  if (!parentRow) return ruleRefusal(ruleId, "srih_targetrecord", "The parent record does not exist.");
  const record = accessOf(parentRow);
  const personTarget = targetOf(body[SUGGESTED_PERSON_BIND]);
  if (!personTarget) return { scope: record.scope as string, sensitivity: record.sensitivity as string };
  const personRow = findVisibleRow(context, personTarget.entitySet, personTarget.id);
  if (!personRow) return ruleRefusal(ruleId, "srih_suggestedperson", "The person does not exist.");
  const person = accessOf(personRow);
  return {
    scope: sharedScope(record.scope as string, person.scope as string),
    sensitivity: stricterOf(record.sensitivity as string, person.sensitivity as string),
  };
}

/** RS-31 (2): a suggestion about the roles of someone names that person. */
function checkSuggestionNamesPerson(entitySet: string, body: ColumnValues): Reply | undefined {
  if (entitySet !== SUGGESTIONS || body.srih_field !== "roles" || body[SUGGESTED_PERSON_BIND] !== undefined) return undefined;
  return ruleRefusal("RS-31", "srih_suggestedperson", "A role suggestion names the person it is about.");
}

/**
 * RS-31 (3) and (4): the person and the target of a suggestion never change, and once the user's action is recorded
 * the action, who and when never change. A body that sends the stored value again is accepted.
 */
function checkSuggestionUnchanged(row: StoredRow, body: ColumnValues): Reply | undefined {
  if (row.entitySet !== SUGGESTIONS) return undefined;
  const personTarget = targetOf(body[SUGGESTED_PERSON_BIND]);
  if (body[SUGGESTED_PERSON_BIND] !== undefined && personTarget?.id !== row.columns[SUGGESTED_PERSON_READ]) {
    return ruleRefusal("RS-31", "srih_suggestedperson", "The person a suggestion is about never changes.");
  }
  if (body.srih_targetrecord !== undefined && body.srih_targetrecord !== row.columns.srih_targetrecord) {
    return ruleRefusal("RS-31", "srih_targetrecord", "The record a suggestion is about never changes.");
  }
  if (!row.columns.srih_action) return undefined;
  const changed = SUGGESTION_OUTCOME_COLUMNS.find((column) => {
    if (body[column] === undefined) return false;
    if (column !== "srih_user@odata.bind") return body[column] !== row.columns[column];
    return targetOf(body[column])?.id !== row.columns._srih_user_value;
  });
  return changed ? ruleRefusal("RS-31", changed.replace(BIND_SUFFIX, ""), "The outcome of a suggestion is recorded once.") : undefined;
}

function applyScopeRule(context: OperationContext, entitySet: string, body: ColumnValues): RuleOutcome {
  const rule = scopeRuleOf(entitySet);
  const ruleId = rule === "link-stricter" ? "RS-03" : rule.startsWith("pair-stricter") ? (entitySet.startsWith("srih_watch") ? "RS-56" : "RS-43") : rule.startsWith("suggestion-stricter") ? "RS-31" : rule.startsWith("child-of") ? "RS-02" : "RS-01";
  if (rule === "no-parent") {
    for (const column of ["srih_scope", "srih_sensitivity"]) {
      if (body[column] === undefined) return { refusal: ruleRefusal(ruleId, column, "A value is required when the record is created."), body };
    }
    return { body };
  }
  const expected = expectedAccess(context, entitySet, body, ruleId);
  if (expected === undefined) return { body };
  if ("status" in expected) return { refusal: expected, body };
  const wanted = optionsOf(expected.scope, expected.sensitivity);
  for (const column of ["srih_scope", "srih_sensitivity"]) {
    if (body[column] !== undefined && body[column] !== wanted[column]) {
      return { refusal: ruleRefusal(ruleId, column, "The value must be the one the parent, the link or the reference rule gives."), body };
    }
  }
  return { body: { ...body, ...wanted } };
}

// ----- RS-04, RS-07 and the hub user pair: links and reference values -----

// An external person holds a stakeholder-side role; an internal person holds a client-side role (FR-016).
const SIDE_OF_PERSON_TYPE: Record<string, string> = { external: "stakeholder", internal: "client" };

function checkLink(context: OperationContext, body: ColumnValues): Reply | undefined {
  const roleColumn = "srih_role@odata.bind";
  const roleTarget = targetOf(body[roleColumn]);
  if (!roleTarget) return ruleRefusal("RS-04", "srih_role", "A link has exactly one role.");
  const role = context.store.find(roleTarget.entitySet, roleTarget.id);
  const personTarget = targetOf(body["srih_person@odata.bind"]);
  const person = personTarget ? findVisibleRow(context, personTarget.entitySet, personTarget.id) : undefined;
  if (!role) return ruleRefusal("RS-04", "srih_role", "The role does not exist.");
  if (person && role.columns.srih_side !== SIDE_OF_PERSON_TYPE[String(person.columns.srih_persontype)]) {
    return ruleRefusal("RS-04", "srih_role", "The role's side does not match the person's type.");
  }
  return undefined;
}

// RS-07: a retired reference value is refused on a new record or link; records that already hold it keep it.
function checkNoRetiredValue(context: OperationContext, body: ColumnValues): Reply | undefined {
  for (const [column, value] of Object.entries(body)) {
    const target = column.endsWith(BIND_SUFFIX) ? targetOf(value) : undefined;
    const row = target ? context.store.find(target.entitySet, target.id) : undefined;
    if (row?.columns.srih_active === false) {
      return ruleRefusal("RS-07", column.slice(0, -BIND_SUFFIX.length), "A retired value is not accepted on a new record or link.");
    }
  }
  return undefined;
}

// FR-022: an internal person is linked to exactly one hub user, and a hub user to one internal person.
function checkHubUserPair(context: OperationContext, body: ColumnValues): Reply | undefined {
  if (body.srih_persontype !== "internal") return undefined;
  const hubUser = targetOf(body["srih_hubuser@odata.bind"]);
  if (!hubUser) return ruleRefusal("RS-06", "srih_hubuser", "An internal person is linked to one hub user.");
  const taken = context.store.rowsOf("contacts").some((row) => row.columns._srih_hubuser_value === hubUser.id);
  return taken ? ruleRefusal("RS-06", "srih_hubuser", "This hub user is already linked to an internal person.") : undefined;
}

// ----- the interaction types (F-016 CR-F016-01 part A, ADR-F016-03) -----

interface InteractionTypeEntry {
  code: string;
  internalOnly: boolean;
  active: boolean;
}

function settingValue(context: OperationContext, key: string): string | undefined {
  const setting = context.store.rowsOf("srih_settings").find((row) => row.columns.srih_key === key);
  return setting === undefined ? undefined : String(setting.columns.srih_value ?? "");
}

/**
 * The types the setting `interaction.types` lists, or nothing while the setting is absent or is not a list. An entry
 * with no `active` is active and one with no `internalOnly` is not internal only.
 */
function configuredTypes(context: OperationContext): InteractionTypeEntry[] | undefined {
  const text = settingValue(context, SETTING_INTERACTION_TYPES);
  if (text === undefined) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!Array.isArray(parsed)) return undefined;
  return parsed.flatMap((entry): InteractionTypeEntry[] => (typeof entry?.code === "string"
    ? [{ code: entry.code, internalOnly: entry.internalOnly === true, active: entry.active !== false }]
    : []));
}

/** RS-06 and RS-07 for the type: it must be on the list, and a retired one is refused on a create or a change of type. */
function checkInteractionType(context: OperationContext, current: StoredRow | undefined, body: ColumnValues): Reply | undefined {
  // Once the seed holds the type rows, RS-33 judges the code against them and the setting no longer decides.
  if (codesAreJudgedAgainstRows(context)) return undefined;
  const sent = body.srih_interactiontype;
  if (sent === undefined) return undefined;
  // A record that already holds a code keeps it when another field changes, even after the code is retired.
  if (current !== undefined && current.columns.srih_interactiontype === sent) return undefined;
  const listed = configuredTypes(context) ?? defaultInteractionTypes().map((code) => ({ code, internalOnly: false, active: true }));
  const entry = listed.find((candidate) => candidate.code === sent);
  if (!entry) return ruleRefusal("RS-06", "srih_interactiontype", "The type is not on the list of interaction types.");
  if (!entry.active) return ruleRefusal("RS-07", "srih_interactiontype", "A retired type is not accepted on a new interaction or a change of type.");
  return undefined;
}

// ----- RS-33 (F-034 CR-03): a code names an active row of its reference table -----

/**
 * Whether the codes are judged against the reference rows: switched on (T015) when the store holds the interaction type
 * rows, which F-034's seed does. A store seeded without them (an older pack, or a test's own small seed) would refuse
 * every create of an interaction, so there the setting `interaction.types` still decides the type, as F-016 built it.
 */
function codesAreJudgedAgainstRows(context: OperationContext): boolean {
  return context.store.rowsOf("srih_interactiontypes").length > 0;
}

interface CodeColumn {
  entitySet: string;
  column: string;
  /** The reference table that holds the codes. */
  table: string;
  /** Only the rows of this scale are the codes of the column (`srih_ratingvalues` holds two scales). */
  scale?: string;
}

const CODE_COLUMNS: readonly CodeColumn[] = [
  { entitySet: "srih_interactions", column: "srih_interactiontype", table: "srih_interactiontypes" },
  { entitySet: "srih_interactions", column: "srih_sentiment", table: "srih_ratingvalues", scale: "sentiment" },
  { entitySet: "srih_assessments", column: "srih_sentiment", table: "srih_ratingvalues", scale: "sentiment" },
  { entitySet: "srih_assessments", column: "srih_statusrating", table: "srih_ratingvalues", scale: "status-rating" },
];

function codeRow(context: OperationContext, spec: CodeColumn, code: unknown): StoredRow | undefined {
  return context.store.rowsOf(spec.table).find((row) => row.columns.srih_code === code
    && (spec.scale === undefined || row.columns.srih_scale === spec.scale));
}

/**
 * RS-33: a code sent on a create, or changed on an existing record, must name a row of its reference table, and the row
 * must be active (a retired one is refused with the RS-07 wording). A record that already holds the code keeps it, and
 * `null` clears an optional code. Judged only once the store holds the rows (codesAreJudgedAgainstRows).
 */
function checkCodesNameActiveRows(context: OperationContext, entitySet: string, current: StoredRow | undefined, body: ColumnValues): Reply | undefined {
  if (!codesAreJudgedAgainstRows(context)) return undefined;
  for (const spec of CODE_COLUMNS.filter((candidate) => candidate.entitySet === entitySet)) {
    const sent = body[spec.column];
    if (sent === undefined || sent === null || current?.columns[spec.column] === sent) continue;
    const row = codeRow(context, spec, sent);
    if (!row) return ruleRefusal("RS-33", spec.column, "The code names no row of its reference table.");
    if (row.columns.srih_active === false) return ruleRefusal("RS-07", spec.column, "A retired value is not accepted on a new record or a change of this field.");
  }
  return undefined;
}

// ----- RS-05: confirming an interaction -----

/**
 * Whether the type is internal only. Once the seed holds the type rows, the row's `internalOnly` decides (F-034 CR-03,
 * FS-DM-02). Before that the setting `interaction.types` decides when it exists, and while it does not, the retired
 * setting `interaction.internalOnlyTypes` (a comma list) still decides, so a store seeded before F-016 works.
 */
function isInternalOnly(context: OperationContext, interactionType: unknown): boolean {
  const code = String(interactionType).toLowerCase();
  if (codesAreJudgedAgainstRows(context)) {
    return codeRow(context, CODE_COLUMNS[0], code)?.columns.srih_internalonly === true;
  }
  const listed = configuredTypes(context);
  if (listed) return listed.some((entry) => entry.code === code && entry.internalOnly);
  const legacy = String(settingValue(context, SETTING_INTERNAL_ONLY_TYPES) ?? "").split(",");
  return legacy.map((type) => type.trim().toLowerCase()).includes(code);
}

// An interaction becomes Confirmed only with an internal person link and, unless its type is set as internal only,
// an external person link (FR-017). `id` is the interaction, which has no links yet when it is being created.
function checkCanConfirm(context: OperationContext, id: string, interactionType: unknown): Reply | undefined {
  const personTypes = context.store.linksOfArtefact(id).map((link) => {
    const person = context.store.find("contacts", String(link.columns._srih_person_value));
    return person?.columns.srih_persontype;
  });
  const hasInternal = personTypes.includes("internal");
  const hasExternal = personTypes.includes("external") || isInternalOnly(context, interactionType);
  return hasInternal && hasExternal ? undefined : ruleRefusal("RS-05", "srih_status", "Confirming needs an internal person link and, unless internal only, an external person link.");
}

/**
 * F-022 makes `srih_authors` required on a position version, and the store sets it (position-rules.ts). A version written through
 * an earlier feature's path, under a position that is not F-022's, names no authors and keeps its earlier behaviour: it is not
 * refused for the missing column (pr feedback 5, ruling 1).
 */
function isStoreSetOnF022Only(context: OperationContext, entitySet: string, column: string, body: ColumnValues): boolean {
  if (entitySet !== "srih_positionversions" || column !== "srih_authors") return false;
  const target = targetOf(body[PARENT_COLUMN.srih_positionversions]);
  const position = target ? context.store.find(target.entitySet, target.id) : undefined;
  return position !== undefined && !isF022Row(position);
}

// ----- the entry points -----

/** Judges a create and returns the body to save, with scope, sensitivity and owning team filled in. */
// ----- RS-46: the two moments a write stamps (F-031 CR-F031-02, FR-017, FR-006) -----

/**
 * RS-46: `srih_confirmedon` is accepted only in the write that sets `srih_status` to `confirmed`, and never again once the
 * row holds it; `srih_lastrecertifiedon` is accepted only in a write that also names `srih_nextreviewdate` (the recertify
 * write). A user write that names either on its own is refused, so a person cannot make a record look confirmed or
 * recertified. The store holds no caller kind to tell a "confirm path" from a "user", so the rule judges the write itself.
 */
export function checkStamps(entitySet: string, current: StoredRow | undefined, body: ColumnValues): Reply | undefined {
  if (entitySet === "srih_interactions" && body.srih_confirmedon !== undefined) {
    const confirming = body.srih_status === "confirmed" && current?.columns.srih_status !== "confirmed";
    if (!confirming) return ruleRefusal("RS-46", "srih_confirmedon", "It is set in the write that confirms the interaction, and only then.");
    if (current?.columns.srih_confirmedon) return ruleRefusal("RS-46", "srih_confirmedon", "It is set once and never changed.");
  }
  const recertifiable = ["accounts", "contacts", "srih_positions"].includes(entitySet);
  if (recertifiable && body.srih_lastrecertifiedon !== undefined && body.srih_nextreviewdate === undefined) {
    return ruleRefusal("RS-46", "srih_lastrecertifiedon", "It is set in the write that recertifies a record, with its next review date.");
  }
  return undefined;
}

export function prepareCreate(context: OperationContext, entitySet: string, id: string, body: ColumnValues): RuleOutcome {
  const refuse = (refusal: Reply | undefined): RuleOutcome | undefined => (refusal ? { refusal, body } : undefined);
  if (entitySet === "srih_links" && !targetOf(body["srih_role@odata.bind"])) return { refusal: ruleRefusal("RS-04", "srih_role", "A link has exactly one role."), body };

  const shape = refuse(checkShape(entitySet, body));
  if (shape) return shape;
  const scoped = applyScopeRule(context, entitySet, body);
  if (scoped.refusal) return scoped;
  const filled = scoped.body;

  const rules = [
    checkStamps(entitySet, undefined, filled),
    entitySet === "srih_links" ? checkLink(context, filled) : undefined,
    checkNoRetiredValue(context, filled),
    checkDocumentLinkAccess(context, entitySet, filled),
    checkSuggestionNamesPerson(entitySet, filled),
    entitySet === "srih_interactions" ? checkInteractionType(context, undefined, filled) : undefined,
    checkCodesNameActiveRows(context, entitySet, undefined, filled),
    entitySet === "contacts" ? checkHubUserPair(context, filled) : undefined,
  ];
  const broken = rules.find((refusal) => refusal !== undefined);
  if (broken) return { refusal: broken, body };

  const missing = requiredOnCreate(entitySet).find((column) => (filled[column] === undefined || filled[column] === null) && !isStoreSetOnF022Only(context, entitySet, column, filled));
  if (missing) return { refusal: ruleRefusal("RS-06", missing, "A value is required when the record is created."), body };

  if (entitySet === "srih_interactions" && filled.srih_status === "confirmed") {
    const judge = () => checkCanConfirm(context, id, filled.srih_interactiontype);
    // In a change set the links follow the interaction, so RS-05 is judged when they are all in (F-018 data-model §9).
    if (context.atCommit) {
      context.atCommit.push(judge);
    } else {
      const cannotConfirm = judge();
      if (cannotConfirm) return { refusal: cannotConfirm, body };
    }
  }
  return { body: { ...withRiskRating(entitySet, filled), _ownerid_value: owningTeamOf(filled) } };
}

// ----- RS-29: a proposal is decided only by the session's participant (F-033 CR-F033-01 part E, FR-029; was RS-25) -----

/**
 * RS-29: a change to a session proposal is refused with 403 unless the caller is the participant the proposal's session
 * names, whatever the caller's role. Fails closed: a session that cannot be found, or that names no participant, gives
 * the refusal too. A copy of the access model's `session-participant` condition (CR-F033-02 C): early warning only.
 */
export function refuseProposalChangeByNonParticipant(context: OperationContext, row: StoredRow): Reply | undefined {
  if (row.entitySet !== "srih_sessionproposals") return undefined;
  const session = context.store.find("srih_knowledgesessions", String(row.columns._srih_knowledgesession_value));
  const participant = session?.columns._srih_participant_value;
  if (typeof participant === "string" && participant === context.userId) return undefined;
  return forbiddenReply("SRIH:RS-29:srih_status Only the participant of the session decides its proposals.");
}

/**
 * RS-35 (F-034): the create the backend service identity makes of a usage mark. The table is a reference table (hub-wide,
 * general), so no parent and no signed-in user is looked at: the shape is judged (RS-08, RS-06), the required columns
 * must be present, and the scope, level and owning team are filled in as for any reference row.
 */
export function prepareReferenceCreate(entitySet: string, body: ColumnValues): RuleOutcome {
  const shape = checkShape(entitySet, body);
  if (shape) return { refusal: shape, body };
  const filled = { ...body, ...optionsOf("hub-wide", "general") };
  const missing = requiredOnCreate(entitySet).find((column) => filled[column] === undefined || filled[column] === null);
  if (missing) return { refusal: ruleRefusal("RS-06", missing, "A value is required when the record is created."), body };
  return { body: { ...filled, _ownerid_value: owningTeamOf(filled) } };
}

/** The rules that judge a change to an existing record, in the order they apply. */
export function refuseChange(context: OperationContext, row: StoredRow, body: ColumnValues): Reply | undefined {
  const refusal = refuseProposalChangeByNonParticipant(context, row)
    ?? checkVersion(context, row)
    ?? checkNoRestore(row, body)
    ?? checkNoScopeChange(row, body)
    ?? checkDocumentParentUnchanged(row, body)
    ?? checkSuggestionUnchanged(row, body)
    ?? checkShape(row.entitySet, body)
    ?? checkStamps(row.entitySet, row, body)
    ?? checkNoRetiredValue(context, body)
    ?? (row.entitySet === "srih_interactions" ? checkInteractionType(context, row, body) : undefined)
    ?? checkCodesNameActiveRows(context, row.entitySet, row, body);
  if (refusal) return refusal;
  const isConfirming = row.entitySet === "srih_interactions" && body.srih_status === "confirmed" && row.columns.srih_status !== "confirmed";
  return isConfirming ? checkCanConfirm(context, row.id, body.srih_interactiontype ?? row.columns.srih_interactiontype) : undefined;
}

// ----- RS-15: the access log (F-006 data-model section 8, record-store-access.openapi.yaml) -----

const RECORD_STORE_CONTRACT_FILE = "specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml";
const ACCESS_OVERLAY_CONTRACT_FILE = "specs/006-access-model/contracts/record-store-access.openapi.yaml";
const STORE_SET_COLUMNS = ["createdon", "createdby", "_createdby_value"];
let accessContract: OpenApiContract | undefined;

// F-005's slice with F-006's overlay merged in: the same two files CON-08 reads, so the mock keeps no column list.
function accessLogContract(): OpenApiContract {
  accessContract ??= loadMergedOpenApiContract(RECORD_STORE_CONTRACT_FILE, ACCESS_OVERLAY_CONTRACT_FILE);
  return accessContract;
}

/** RS-15: only the backend service identity creates an entry; a signed-in user is refused. */
export function refuseAccessLogWriter(isServiceIdentity: boolean): Reply | undefined {
  return isServiceIdentity ? undefined
    : forbiddenReply("SRIH:RS-15:srih_accesslogentryid Only the backend service identity writes the access log.");
}

/**
 * RS-15 and RS-08 for a create: the store sets the time and the writer, so a body that sends either is refused,
 * and the body must fit the overlay's AccessLogEntryCreate schema (its id included, no undeclared column).
 */
export function checkAccessLogCreate(body: ColumnValues): Reply | undefined {
  const storeSet = STORE_SET_COLUMNS.find((column) => column in body);
  if (storeSet) return ruleRefusal("RS-08", storeSet, "The store sets this value.");
  if (accessLogContract().validate("AccessLogEntryCreate", body).length > 0) {
    return ruleRefusal("RS-15", "srih_accesslogentryid", "The entry does not fit the access log schema.");
  }
  return undefined;
}

/** RS-15: an entry is never changed or deleted, by anyone, the service identity included (NFR-DAT-02). */
export function accessLogChangeRefusal(): Reply {
  return forbiddenReply("SRIH:RS-15:srih_accesslogentryid The access log is append-only.");
}
