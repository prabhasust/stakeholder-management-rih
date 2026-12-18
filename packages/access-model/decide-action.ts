// The access decision for one action on one record (AM-01 to AM-04; FR-003 to FR-006, FR-038). Pure.
// The order is fixed: no role first (before the record is looked at), then another user's owner-only row (F-018),
// then visibility, then own draft, then the role-rights table. Every refusal carries the receipt of the dimension that decided it.
import { ASSESSMENT_TABLE, grantCoversTable, grantHeld, INTERACTION_TABLE, linkedStakeholderEditsAllowed, ONLY_CONDITION_ON, PERSONAL_VIEW_TABLE, POSITION_TABLES, POSITION_VERSION_TABLE, RECERTIFY_TABLES, ROLE_RIGHTS, STAKEHOLDER_TABLES, type Grant } from "./role-rights";
import type { UserAccess } from "./user-access";
import { canSee, isAnotherUsersRow } from "./visibility";
import { receiptFor, type Action, type KindClass, type Receipt, type RefusalReason, type Scope, type Sensitivity } from "./vocabulary";

/** What the decision needs about one record; never a field value (port section 1). */
export interface RecordFacts {
  table: string;
  kindClass: KindClass;
  scope?: Scope;
  sensitivity?: Sensitivity;
  responsiblePerson?: string;
  submittedBy?: string;
  status?: string;
  hasParent: boolean;
  isLink: boolean;
  /** F-014 CR-F014-04: a person's type; `internal` people are owned by the directory (FR-023). */
  personType?: string;
  /** F-014 CR-F014-06: whether an Organisation or Person is confirmed. Only `false` lets the confirm grant apply. */
  verified?: boolean;
  /** F-016 CR-F016-02 B, F-021 CR-F021-02 A: the kind of removal being asked for on an interaction or a commitment; none named is refused. */
  removalKind?: "soft-delete" | "archive";
  /** F-016 CR-F016-02 B, F-021 CR-F021-02 A: the record's own removal. A restore reads it, so only the matching right restores. */
  removal?: "archived" | "soft-deleted" | null;
  /** F-016 CR-F016-02 C: the responsible persons of the people an interaction links to and of their organisation records. */
  linkedStakeholderOwners?: readonly string[];
  /** F-016 CR-F016-02 A: on a link, the responsible person of the draft interaction it points at (absent: no draft). */
  linkedDraftOwner?: string;
  /** F-018 CR-F018-02 A: the owner of a row of an owner-only table (the capture tables). */
  owner?: string;
  /**
   * F-025 CR-F025-01 A: on an assessment, the hub user ids of its stakeholder's current primary and secondary owners,
   * read as the user. Absent means not known, and nothing is granted (P7).
   */
  stakeholderOwners?: readonly string[];
  /**
   * F-033 CR-F033-02 C: on a session proposal, the hub user id of the session's participant (the person who decides it).
   * Absent means not known, and nothing is granted (P7).
   */
  participant?: string;
  /** F-035 CR-F035-02 A: on a row of a party-only table, every hub user the row names (its `x-party-columns`). */
  parties?: readonly string[];
  /** F-035 CR-F035-02 B: on a row of an activity table, the hub user who wrote it; absent on a system entry. */
  actor?: string;
  /**
   * F-022 CR-F022-01 A: on a position version, every hub user who wrote it. The own-draft refusal bars each of them from
   * approving it. Absent means no author is known, which bars nobody; the store's own rule (RS-40) bars them too.
   */
  authors?: readonly string[];
  /** F-022 CR-F022-01 D: on an open version or a never-approved position, the hub users who may see it. Read by the audience step. */
  audience?: readonly string[];
  /** F-022 CR-F022-01 B: on a position version, the hub user the parent position names as approver. Absent means nobody, so nobody approves. */
  namedApprover?: string;
  /** F-022 CR-F022-01 H: on a position version, the status of the parent position (`never-approved`, `approved`, `retired`). */
  positionStatus?: string;
  /**
   * F-022 CR-F022-01 E: on a position, true when a version is open that the caller cannot see (the store's `openVersionState`
   * says so). Only a change is blocked by it, and only after the role right: a caller with no right is refused for that instead.
   */
  openVersionHidden?: boolean;
}

const KIND_OF_REMOVAL = { archived: "archive", "soft-deleted": "soft-delete" } as const;

/** The actions that would change a record; none of them is open to anyone on an internal person (F-014 FR-023). */
const CHANGING_ACTIONS: readonly Action[] = ["create", "edit", "delete"];
const PERSON_TABLE = "contact";
const POSITION_TABLE = "srih_position";
const RISK_TABLE = "srih_risk";
const COMMITMENT_TABLE = "srih_commitment";
const MIGRATION_TABLES: readonly string[] = ["srih_migrationbatch", "srih_migrationrow"];
const SESSION_TABLE = "srih_knowledgesession";
const PROPOSAL_TABLE = "srih_sessionproposal";
/** F-035: the four tables of the feed, follows, mentions and noted marks; and the two whose rows their writer may change. */
const ACTIVITY_TABLES: readonly string[] = ["srih_activity", "srih_follow", "srih_mention", "srih_notedmark"];
const EDITABLE_ACTIVITY_TABLES: readonly string[] = ["srih_follow", "srih_notedmark"];

/** `reason` is for tests only: it is never logged and never returned to a person (NFR-002). */
export type Decision =
  | { allowed: true; receipt: Receipt }
  | { allowed: false; reason: RefusalReason; receipt: Receipt };

export function refusal(reason: RefusalReason): Decision {
  // Every reason that reaches a decision has a receipt; only log_not_writable has none, and it is not a decision.
  return { allowed: false, reason, receipt: receiptFor(reason) ?? "action" };
}

export function decideAction(user: UserAccess, action: Action, record: RecordFacts): Decision {
  return decideWith(user, action, record, true);
}

/**
 * F-022 CR-F022-01 B: whether the user may return a version to its author with a comment. It asks for the `approve` right as
 * the named approver and has no own-draft step, so a named approver who also wrote the version may return it but not approve
 * it. It is not an `Action`: a return is logged as action `approve`, and no value joins the published list (plan gate feedback 2).
 */
export function decideReturn(user: UserAccess, record: RecordFacts): Decision {
  return decideWith(user, "approve", record, false);
}

/**
 * F-022 CR-F022-01 H: a link to an issue or a position, or an issue-interaction row, is written as `edit` on its parent,
 * or as part of `create` when the parent is being created in the same change. It has no right of its own.
 */
export function decideChildWrite(user: UserAccess, parent: RecordFacts, parentState: "parent-exists" | "parent-being-created"): Decision {
  return decideAction(user, parentState === "parent-exists" ? "edit" : "create", parent);
}

function decideWith(user: UserAccess, action: Action, record: RecordFacts, askOwnDraft: boolean): Decision {
  if (user.roles.length === 0) return refusal("no_role");
  // F-018: decided before scope and level, so the answer never says anything about another user's row.
  if (isAnotherUsersRow(user, record)) return refusal("not_found");
  if (!canSee(user, record.scope, record.sensitivity)) return refusal(whyNotVisible(user, record));
  // F-016 CR-F016-02 A: a draft is its owner's alone; for anyone else it does not exist, whatever the role or action.
  if (isAnotherUsersDraft(user, record)) return refusal("not_found");
  // F-022 CR-F022-01 D: an open version, and a never-approved position, are missing to a user outside their audience.
  if (action !== "create" && isOutsideAudience(user, record)) return refusal("draft_audience");
  if (askOwnDraft && isOwnDraft(user, action, record)) return refusal("own_draft");
  // F-014 CR-F014-04: the directory sync is the only writer of an internal person (ADR-F014-03), whatever the role.
  if (isDirectoryOwned(action, record)) return refusal("directory_owned");
  // F-025 CR-F025-01: an assessment is created by a current owner of its stakeholder and never changed or deleted.
  const assessmentDecision = record.table === ASSESSMENT_TABLE ? decideAssessmentAction(user, action, record) : undefined;
  if (assessmentDecision) return assessmentDecision;
  // F-035 CR-F035-02 B: the four activity tables add their own rule to the role table.
  const activityDecision = ACTIVITY_TABLES.includes(record.table) ? decideActivityAction(user, action, record) : undefined;
  if (activityDecision) return activityDecision;
  // F-033 CR-F033-02: on a migration or session table one named condition is the only grant that counts.
  const onlyCondition = ONLY_CONDITION_ON[record.table]?.[action];
  const granted = user.roles.some((role) => ROLE_RIGHTS[role][action]
    .filter((grant) => onlyCondition === undefined || grant.condition === onlyCondition)
    .some((grant) => grantApplies(grant, user, record)));
  if (!granted) return refusal("action_not_allowed");
  // F-022 CR-F022-01 E: the open-version block comes after the role right, so a caller who may change nothing is told 403
  // and never learns that a hidden change is in progress.
  if (isBlockedByOpenVersion(action, record)) return refusal("change_in_progress");
  return { allowed: true, receipt: "action" };
}

/** F-022 CR-F022-01 E: a change to a position or a version while a version the caller cannot see is open. */
export function isBlockedByOpenVersion(action: Action, record: RecordFacts): boolean {
  return record.openVersionHidden === true && CHANGING_ACTIONS.includes(action) && POSITION_TABLES.includes(record.table);
}

/**
 * F-022 CR-F022-01 D (ADR-F022-02): whether the record is one only its audience may see. That is a Draft or In review version,
 * a Discarded version (nobody), and a never-approved position. The audience is the owner and the authors, and the named approver
 * while the version is In review; the store works it out and the hub only reads it. An audience that is not known fails closed.
 */
export function isOutsideAudience(user: UserAccess, record: RecordFacts): boolean {
  if (record.table === POSITION_VERSION_TABLE) {
    if (record.status === "discarded") return true;
    if (record.status !== "draft" && record.status !== "in-review") return false;
    // A version with neither an audience nor authors was written by an earlier feature's path or seed and is seen as before
    // (pr feedback 5, ruling 1). An F-022 version always has both, so one with authors and no audience still fails closed.
    if (record.audience === undefined && record.authors === undefined) return false;
  } else if (record.table === POSITION_TABLE) {
    if (record.status !== "never-approved") return false;
  } else {
    return false;
  }
  return record.audience?.includes(user.hubUserId) !== true;
}

/**
 * F-035 CR-F035-02 B: the rules the four activity tables add to the role table.
 * - `delete` is refused for every role, and `edit` is refused for every role on an entry or a mention (both are kept).
 * - `create`, and `edit` of a follow or a noted mark, need a right to view business records (no update right on the
 *   record is needed to follow, mention or mark: spec P-02) **and** the caller to be the row's `actor`, so nobody can
 *   write a row in another user's name or in no one's. The actor fact stands in for the per-role condition.
 * Returns the decision, or undefined when the role table decides as for any other record (view, export, approve).
 */
function decideActivityAction(user: UserAccess, action: Action, record: RecordFacts): Decision | undefined {
  if (action === "delete") return refusal("action_not_allowed");
  if (action === "edit" && !EDITABLE_ACTIVITY_TABLES.includes(record.table)) return refusal("action_not_allowed");
  if (action !== "create" && action !== "edit") return undefined;
  return mayWriteActivityRow(user, record) ? { allowed: true, receipt: "action" } : refusal("action_not_allowed");
}

function mayWriteActivityRow(user: UserAccess, record: RecordFacts): boolean {
  const holdsViewRight = user.roles.some((role) => ROLE_RIGHTS[role].view.some((grant) => grant.kindClass === record.kindClass && grantHeld(grant, user)));
  return holdsViewRight && record.actor !== undefined && record.actor === user.hubUserId;
}

/**
 * F-025 CR-F025-01 (`owned-stakeholder-assessment`): the two rules an assessment adds to the role table.
 * - `edit` and `delete` are refused for every role: an assessment is kept for ever.
 * - `create` needs a create right on the business class (the role table says which roles) **and** the user in
 *   `stakeholderOwners`. The owner fact stands in for the per-role condition (`own`, `owned-stakeholder`), which was
 *   written for records that have a responsible person; an assessment has none. A missing fact grants nothing.
 * Returns the decision, or undefined when the role table decides as for any other record (view, export, approve).
 */
function decideAssessmentAction(user: UserAccess, action: Action, record: RecordFacts): Decision | undefined {
  if (action === "edit" || action === "delete") return refusal("action_not_allowed");
  if (action !== "create") return undefined;
  return mayCreateAssessment(user, record) ? { allowed: true, receipt: "action" } : refusal("action_not_allowed");
}

function mayCreateAssessment(user: UserAccess, record: RecordFacts): boolean {
  // F-027: a personal-view grant is a create right on the business class for that one table only, so it is left out here.
  const holdsCreateRight = user.roles.some((role) => ROLE_RIGHTS[role].create.some((grant) =>
    grant.kindClass === record.kindClass && grantCoversTable(grant, record.table) && grantHeld(grant, user)));
  return holdsCreateRight && record.stakeholderOwners?.includes(user.hubUserId) === true;
}

/**
 * AM-04: which of the two reasons a record the user may not see gets. Both give receipt `scope`, so a person can
 * never tell them apart; the reason only lets a test check the rule. Below clearance means the user holds the
 * record's scope (every scope of a composite one) but not the level.
 */
function whyNotVisible(user: UserAccess, record: RecordFacts): RefusalReason {
  const { scope } = record;
  if (scope === undefined || record.sensitivity === undefined) return "out_of_scope";
  const holdsScope = scope === "hub-wide" ? true
    : scope === "network-and-retail-facing" ? user.scopes.includes("network") && user.scopes.includes("retail-facing")
      : user.scopes.includes(scope);
  return holdsScope ? "below_clearance" : "out_of_scope";
}

/**
 * F-016 FR-020: a draft interaction, or a link to one, that belongs to someone else. A draft with no responsible person
 * belongs to nobody, so it counts as another's (fail closed).
 */
export function isAnotherUsersDraft(user: UserAccess, record: RecordFacts): boolean {
  if (record.table === INTERACTION_TABLE) return record.status === "draft" && record.responsiblePerson !== user.hubUserId;
  return record.isLink && record.linkedDraftOwner !== undefined && record.linkedDraftOwner !== user.hubUserId;
}

/**
 * AM-03: nobody approves a Position Version they wrote, whatever roles they hold (FR-005). F-022 CR-F022-01 A: every author
 * is barred, not only the one who submitted it; `submittedBy` still counts, so a row that names only a submitter is as safe as before.
 */
function isOwnDraft(user: UserAccess, action: Action, record: RecordFacts): boolean {
  return action === "approve" && record.table === POSITION_VERSION_TABLE
    && (record.submittedBy === user.hubUserId || record.authors?.includes(user.hubUserId) === true);
}

/** F-014 FR-023: a create, edit or delete of an internal person. Viewing one is decided as for any person. */
function isDirectoryOwned(action: Action, record: RecordFacts): boolean {
  return record.table === PERSON_TABLE && record.personType === "internal" && CHANGING_ACTIONS.includes(action);
}

function grantApplies(grant: Grant, user: UserAccess, record: RecordFacts): boolean {
  if (grant.kindClass !== record.kindClass || !grantHeld(grant, user)) return false;
  const isOwn = record.responsiblePerson !== undefined && record.responsiblePerson === user.hubUserId;
  switch (grant.condition) {
    case "any": return true;
    case "own": return isOwn;
    case "owned-stakeholder": return isOwn && STAKEHOLDER_TABLES.includes(record.table);
    // F-022 CR-F022-01 B: the approve right is the named approver's alone; nobody named means nobody approves.
    case "named-approver": return record.table === POSITION_VERSION_TABLE && record.namedApprover !== undefined && record.namedApprover === user.hubUserId;
    case "not-position": return !POSITION_TABLES.includes(record.table);
    case "while-elevated": return true; // the mark was checked above; visibility already limits it to the elevation
    case "unverified-stakeholder": return STAKEHOLDER_TABLES.includes(record.table) && record.verified === false;
    case "risk-escalation": return record.table === RISK_TABLE;
    case "personal-view": return record.table === PERSONAL_VIEW_TABLE;
    case "recertify": return RECERTIFY_TABLES.includes(record.table);
    // F-033 CR-F033-02: the table is checked by ONLY_CONDITION_ON in decideAction, so these only need to be true.
    case "migration": return MIGRATION_TABLES.includes(record.table);
    case "knowledge-session": return record.table === SESSION_TABLE;
    case "session-participant": return record.table === PROPOSAL_TABLE && record.participant !== undefined && record.participant === user.hubUserId;
    case "own-saved-view": return false; // no saved view exists until F-027 (CR-F033-02 E), so no export is granted yet
    case "soft-delete": return removalAllowed(record, "soft-delete");
    case "archive": return removalAllowed(record, "archive");
    // An interaction the user is responsible for counts too (DEC-F016-07), so this grant also covers "their own".
    case "owned-stakeholder-link": return record.table === INTERACTION_TABLE && (isOwn || (linkedStakeholderEditsAllowed() && record.linkedStakeholderOwners?.includes(user.hubUserId) === true));
  }
}

/** The tables whose removal has a kind: F-016's interaction and, since F-021 CR-F021-02 part A, the commitment. */
const TABLES_WITH_REMOVAL_KINDS: readonly string[] = [INTERACTION_TABLE, COMMITMENT_TABLE];

/**
 * The removal grants decide an interaction and a commitment: the kind asked for must match the grant. A record that is
 * already removed can only be restored, and the restore is the right of the kind that removed it. Any other table is
 * not asked about the kind.
 */
function removalAllowed(record: RecordFacts, kind: "soft-delete" | "archive"): boolean {
  if (!TABLES_WITH_REMOVAL_KINDS.includes(record.table)) return true;
  const asked = record.removal ? KIND_OF_REMOVAL[record.removal] : record.removalKind;
  return asked === kind;
}
