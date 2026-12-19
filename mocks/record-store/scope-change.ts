// RS-14, the records mock's scope-change bound action srih_ChangeScopeAndSensitivity (F-006 FR-013, FR-014, FR-017;
// contracts/record-store-access.openapi.yaml changeScopeAndSensitivity; data-model sections 10, 12 and 13).
// One step moves a record that has no parent, its children and its links (each link re-set by RS-03), writes the
// `scope-change` access log entry and one held move (RS-16) for each Document the record links to. If the entry or a
// held move cannot be written, nothing changes and the reply is 503.
// F-008's table privileges also use the id RS-14 (table-privileges.ts); CR-F006-02 decides which one moves, so neither
// is renamed here. A copy of the store's rule: early warning only, the real store is the evidence (NFR-INT-11).
import { randomUUID } from "node:crypto";
import { canUserSee } from "./access-rules";
import { isOwnerOnlyTable } from "./capture-owner-rule";
import { entitySetOfTable, logicalNameOfEntitySet, scopeOptionOf, scopeRuleOf, sensitivityOptionOf, type Sensitivity } from "./columns";
import { etagOf, findVisibleRow, headerText, type OperationContext } from "./operation-context";
import {
  checkAccessLogCreate, checkVersion, PARENT_COLUMN, ruleRefusal, sharedScope, stricterOf,
} from "./record-rules";
import { isOpenNotification, NOTIFICATIONS } from "./notification-rules";
import { owningTeamOf } from "./owning-team";
import { refuseOutsideOpenAudience } from "./position-rules";
import { badRequestReply, ERROR_CODES, errorReply, forbiddenReply, notFoundReply, type Reply } from "./reply";
import { rolesOfGroups } from "./role-rights-copy";
import { RECORDS_SERVICE_WRITER_ID } from "../shared/persona";
import {
  ACCESS_LOG_ENTITY_SET, accessOf, INCOMPLETE_MOVE_ENTITY_SET, type ColumnValues, type RecordStore, type StoredRow,
} from "./store";

const TEAM_SCOPES: readonly string[] = ["network", "retail-facing"];
const LEVELS: readonly string[] = ["general", "sensitive", "restricted"];
const BODY_PROPERTIES: readonly string[] = ["Scope", "Sensitivity", "LogRequestId", "LogDetail"];
const MAX_REQUEST_ID_CHARACTERS = 64;
const MAX_DETAIL_CHARACTERS = 500;
const BIND_SUFFIX = "@odata.bind";
const LINKS = "srih_links";
const ISSUE_INTERACTIONS = "srih_issueinteractions";
const SUGGESTIONS = "srih_aisuggestions";
const DOCUMENTS = "srih_documents";
/**
 * The action writes its entry under its own privilege, not the caller's rights (data-model section 10). The mock has
 * one writer that is not a user, the backend service persona, so the entry's `createdby` names it.
 */
const ACTION_WRITER_ID = RECORDS_SERVICE_WRITER_ID;

/** What the caller asked for: the new scope and level, and what the entry carries from the BFF. */
interface ScopeTarget {
  scope: string;
  sensitivity: Sensitivity;
  requestId: string;
  detail?: string;
}

/** The rows one change touches, worked out before anything is written. */
interface MovePlan {
  record: StoredRow;
  children: StoredRow[];
  links: StoredRow[];
  documentIds: string[];
}

/** changeScopeAndSensitivity: the bound action on one record of `entitySet`. */
export function changeScopeAndSensitivity(context: OperationContext, entitySet: string, id: string, body: ColumnValues): Reply {
  const target = targetOf(body);
  if ("status" in target) return target;
  if (scopeRuleOf(entitySet) !== "no-parent") {
    return ruleRefusal("RS-14", "srih_scope", "A child record or a link changes only with its parent.");
  }
  if (headerText(context.headers["if-match"]) === undefined) return badRequestReply("If-Match is required.");
  // A record the caller may not see gets the same 404 as a missing one (RS-09), before any other rule is read.
  const record = findVisibleRow(context, entitySet, id);
  if (!record) return notFoundReply();
  // RS-21 (F-018): a capture row keeps the scope and level it was made with, even for its owner.
  if (isOwnerOnlyTable(entitySet)) return ruleRefusal("RS-21", "srih_scope", "The scope of this row does not change.");
  // F-022 RS-41: a position with an open version is changed by that version's audience alone, a scope change included.
  const refusal = refuseByLeadRule(context, target) ?? refuseOutsideOpenAudience(context, record) ?? checkVersion(context, record);
  if (refusal) return refusal;

  const plan = planOf(context.store, record);
  const entry = entryOf(context, plan, target);
  // Every row is checked before any is written, so a row that cannot be written leaves the whole change undone.
  const unwritable = refuseUnwritable(context.store, entry, plan);
  if (unwritable) return unwritable;
  applyMove(context, plan, target);
  context.store.appendAccessLogEntry(String(entry.srih_accesslogentryid), entry, ACTION_WRITER_ID);
  return {
    status: 200,
    body: {
      ChildrenReset: plan.children.length, LinksReset: plan.links.length, DocumentsHeld: plan.documentIds.length,
      Version: etagOf(record), LogEntryId: entry.srih_accesslogentryid,
    },
  };
}

/** The request body (contract: Scope, Sensitivity, LogRequestId, optional LogDetail, nothing else), or the 400. */
function targetOf(body: ColumnValues): ScopeTarget | Reply {
  const undeclared = Object.keys(body).find((name) => !BODY_PROPERTIES.includes(name));
  if (undeclared) return badRequestReply(`Could not find a property named '${undeclared}'.`);
  // Only a team scope can be a target (CHK019).
  if (!TEAM_SCOPES.includes(String(body.Scope))) return ruleRefusal("RS-14", "srih_scope", "The new scope must be a team scope.");
  if (!LEVELS.includes(String(body.Sensitivity))) return ruleRefusal("RS-14", "srih_sensitivity", "The new level is not a sensitivity level.");
  const { LogRequestId: requestId, LogDetail: detail } = body;
  if (typeof requestId !== "string" || requestId === "" || requestId.length > MAX_REQUEST_ID_CHARACTERS) {
    return badRequestReply("LogRequestId must be 1 to 64 characters.");
  }
  if (detail !== undefined && (typeof detail !== "string" || detail.length > MAX_DETAIL_CHARACTERS)) {
    return badRequestReply("LogDetail must be at most 500 characters.");
  }
  return { scope: String(body.Scope), sensitivity: body.Sensitivity as Sensitivity, requestId, detail };
}

/**
 * The mock's copy of AM-07: only an S&E lead, who holds the target scope and is cleared to the new level in it. The
 * current scope and the old level were already judged by the 404 above (a lead who cannot see the record).
 */
function refuseByLeadRule(context: OperationContext, target: ScopeTarget): Reply | undefined {
  const { user } = context;
  if (!rolesOfGroups(user.groupIds).includes("se_lead")) {
    return forbiddenReply("SRIH:RS-14:srih_scope Only an S&E lead changes the scope or sensitivity of a record.");
  }
  if (!user.scopes.includes(target.scope as "network")) {
    return forbiddenReply("SRIH:RS-14:srih_scope The caller does not hold the new scope.");
  }
  if (!canUserSee(user, target.scope, target.sensitivity)) {
    return forbiddenReply("SRIH:RS-14:srih_sensitivity The caller is not cleared to the new level in the new scope.");
  }
  return undefined;
}

function planOf(store: RecordStore, record: StoredRow): MovePlan {
  const personLinks = store.rowsOf(LINKS).filter((link) => link.columns._srih_artefact_value === record.id || link.columns._srih_person_value === record.id);
  // F-022 CR-F022-11: an issue-interaction row is re-set from its two ends as a person link is, and counts with the links.
  const pairs = store.rowsOf(ISSUE_INTERACTIONS).filter((pair) => pair.columns._srih_issue_value === record.id || pair.columns._srih_interaction_value === record.id);
  const links = [...personLinks, ...pairs];
  // F-032 RS-50: a notification already sent, discarded or not sent keeps the scope and level it was raised with.
  const children = childrenOf(store, record.id).filter((child) => child.entitySet !== NOTIFICATIONS || isOpenNotification(child));
  return { record, children, links, documentIds: linkedDocumentIdsOf(store, record.id, links) };
}

/**
 * Every row whose parent is this record, in each child table (RS-02). F-015 RS-31: also every role suggestion that is
 * about this record as the person it names, so the move reaches a suggestion from either end. A row is listed once.
 */
function childrenOf(store: RecordStore, id: string): StoredRow[] {
  const byParent = Object.entries(PARENT_COLUMN).flatMap(([childSet, parentColumn]) => store.rowsOf(childSet).filter((row) => {
    // F-035 rows name their record by a plain id column, beside a column holding its table.
    if (parentColumn === "srih_record") return String(row.columns[parentColumn] ?? "").toLowerCase() === id.toLowerCase();
    // An AI suggestion names its parent as `<table>:<id>` text; every other child has a lookup column.
    if (!parentColumn.endsWith(BIND_SUFFIX)) return String(row.columns[parentColumn] ?? "").endsWith(`:${id}`);
    return row.columns[`_${parentColumn.slice(0, -BIND_SUFFIX.length)}_value`] === id;
  }));
  const aboutThePerson = store.rowsOf(SUGGESTIONS).filter((row) => row.columns._srih_suggestedperson_value === id && !byParent.includes(row));
  return [...byParent, ...aboutThePerson];
}

/**
 * The Documents that move with a record (data-model section 13; F-024 CR-F024-02 part A): those stored with it, whose
 * `srih_parentrecord` is the record. A Document written before F-024 has no parent, so it keeps the earlier selection:
 * the artefact of a link whose person is the record. A linked person or a further record a document is only linked to
 * moves nothing. Each Document is counted once.
 */
function linkedDocumentIdsOf(store: RecordStore, id: string, links: readonly StoredRow[]): string[] {
  const storedWithRecord = store.rowsOf(DOCUMENTS).filter((document) => document.columns.srih_parentrecord === id).map((document) => document.id);
  const artefactIds = links.filter((link) => link.columns._srih_person_value === id).map((link) => String(link.columns._srih_artefact_value));
  const withoutParent = artefactIds.filter((artefactId) => {
    const document = store.find(DOCUMENTS, artefactId);
    return document !== undefined && !document.columns.srih_parentrecord;
  });
  return [...new Set([...storedWithRecord, ...withoutParent])];
}

/** The scope-change entry (data-model section 8), written by the action itself; it names the caller as actingUser. */
function entryOf(context: OperationContext, plan: MovePlan, target: ScopeTarget): ColumnValues {
  const old = accessOf(plan.record);
  return {
    srih_accesslogentryid: randomUUID(), srih_requestid: target.requestId, srih_actinguser: context.userId,
    srih_action: "scope-change", srih_outcome: "allowed", srih_receipt: "action",
    srih_recordtable: logicalNameOfEntitySet(plan.record.entitySet), srih_recordids: plan.record.id, srih_recordcount: 1,
    srih_oldscope: old.scope, srih_newscope: target.scope, srih_oldsensitivity: old.sensitivity, srih_newsensitivity: target.sensitivity,
    srih_childrenreset: plan.children.length, srih_linksreset: plan.links.length, srih_documentsheld: plan.documentIds.length,
    ...(target.detail === undefined ? {} : { srih_detail: target.detail }),
  };
}

/** 503 when the entry or a held move could not be written; the message names which, so the BFF can tell the log apart. */
function refuseUnwritable(store: RecordStore, entry: ColumnValues, plan: MovePlan): Reply | undefined {
  if (!store.isWritable(ACCESS_LOG_ENTITY_SET) || checkAccessLogCreate(entry) !== undefined) {
    return errorReply(503, ERROR_CODES.unavailable, "SRIH:RS-14:srih_accesslogentryid The access log entry could not be written; nothing was changed.");
  }
  if (plan.documentIds.length > 0 && !store.isWritable(INCOMPLETE_MOVE_ENTITY_SET)) {
    return errorReply(503, ERROR_CODES.unavailable, "SRIH:RS-14:srih_incompletemoveid A held move could not be written; nothing was changed.");
  }
  return undefined;
}

/** The scope, level and owning team a moved row is saved with. */
function accessColumnsOf(scope: string, sensitivity: string): ColumnValues {
  const columns = { srih_scope: scopeOptionOf(scope), srih_sensitivity: sensitivityOptionOf(sensitivity) };
  return { ...columns, _ownerid_value: owningTeamOf(columns) };
}

/** Saves the move: the record and its children first, so each link is then re-set from its two ends as they now are. */
function applyMove(context: OperationContext, plan: MovePlan, target: ScopeTarget): void {
  const moved = accessColumnsOf(target.scope, target.sensitivity);
  const suggestions = plan.children.filter((row) => row.entitySet === SUGGESTIONS);
  // A suggestion is re-set below from both of its ends, so it is not given the moved record's values alone.
  for (const row of [plan.record, ...plan.children.filter((child) => child.entitySet !== SUGGESTIONS)]) {
    // F-032 RS-50: an open notification also loses Teams in the same step, and nothing ever sets it back (`no` is one way).
    context.store.change(row, row.entitySet === NOTIFICATIONS ? { ...moved, srih_teamsallowed: "no" } : moved, context.userId);
  }
  for (const link of plan.links) context.store.change(link, linkAccessOf(context.store, link), context.userId);
  for (const suggestion of suggestions) context.store.change(suggestion, suggestionAccessOf(context.store, suggestion), context.userId);
  for (const documentId of plan.documentIds) {
    const document = accessOf(context.store.find(DOCUMENTS, documentId) as StoredRow);
    context.store.addHeldMove({
      srih_documentid: documentId, srih_fromscope: document.scope, srih_fromsensitivity: document.sensitivity,
      srih_toscope: target.scope, srih_tosensitivity: target.sensitivity, srih_requestid: target.requestId,
    });
  }
}

/**
 * RS-31: a role suggestion takes the stricter access of the record it is about and the person it names, as they are now
 * (after the move), pending or decided. With no person it takes its target's values alone.
 */
function suggestionAccessOf(store: RecordStore, suggestion: StoredRow): ColumnValues {
  const [table, targetId] = String(suggestion.columns.srih_targetrecord ?? "").split(":");
  const targetSet = table ? entitySetOfTable(table) : undefined;
  const targetRow = targetSet && targetId ? store.find(targetSet, targetId.toLowerCase()) : undefined;
  if (!targetRow) return {}; // the target is not in this run, so the row keeps the values it has
  const target = accessOf(targetRow);
  const personRow = store.find("contacts", String(suggestion.columns._srih_suggestedperson_value ?? ""));
  if (!personRow) return accessColumnsOf(String(target.scope), String(target.sensitivity));
  const person = accessOf(personRow);
  return accessColumnsOf(sharedScope(String(target.scope), String(person.scope)), stricterOf(String(target.sensitivity), String(person.sensitivity)));
}

/** RS-43: an issue-interaction row spans the scopes of its issue and its interaction and takes the stricter level. */
function pairAccessOf(store: RecordStore, pair: StoredRow): ColumnValues {
  const issueRow = store.find("srih_issues", String(pair.columns._srih_issue_value));
  const interactionRow = store.find("srih_interactions", String(pair.columns._srih_interaction_value));
  // A row whose other end is not in this run cannot be judged, so it keeps the values it has.
  if (!issueRow || !interactionRow) return {};
  const issue = accessOf(issueRow);
  const interaction = accessOf(interactionRow);
  return accessColumnsOf(sharedScope(String(issue.scope), String(interaction.scope)), stricterOf(String(issue.sensitivity), String(interaction.sensitivity)));
}

/** RS-03: a link spans the scopes of its person and its artefact and takes the stricter level of the two. */
function linkAccessOf(store: RecordStore, link: StoredRow): ColumnValues {
  if (link.entitySet === ISSUE_INTERACTIONS) return pairAccessOf(store, link);
  const personRow = store.find("contacts", String(link.columns._srih_person_value));
  const artefactRow = store.findById(String(link.columns._srih_artefact_value));
  // A link whose other end is not in this run cannot be judged, so it keeps the values it has.
  if (!personRow || !artefactRow) return {};
  const person = accessOf(personRow);
  const artefact = accessOf(artefactRow);
  return accessColumnsOf(sharedScope(String(person.scope), String(artefact.scope)), stricterOf(String(person.sensitivity), String(artefact.sensitivity)));
}
