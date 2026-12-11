// The access decision for one action on one record (AM-01 to AM-04; FR-003 to FR-006, FR-038). Pure.
// The order is fixed: no role first (before the record is looked at), then another user's owner-only row (F-018),
// then visibility, then own draft, then the role-rights table. Every refusal carries the receipt of the dimension that decided it.
import { ASSESSMENT_TABLE, grantCoversTable, grantHeld,INTERACTION_TABLE, linkedStakeholderEditsAllowed, PERSONAL_VIEW_TABLE, POSITION_TABLES, POSITION_VERSION_TABLE, ROLE_RIGHTS, STAKEHOLDER_TABLES, type Grant } from "./role-rights";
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
}

const KIND_OF_REMOVAL = { archived: "archive", "soft-deleted": "soft-delete" } as const;

/** The actions that would change a record; none of them is open to anyone on an internal person (F-014 FR-023). */
const CHANGING_ACTIONS: readonly Action[] = ["create", "edit", "delete"];
const PERSON_TABLE = "contact";
const RISK_TABLE = "srih_risk";
const COMMITMENT_TABLE = "srih_commitment";

/** `reason` is for tests only: it is never logged and never returned to a person (NFR-002). */
export type Decision =
  | { allowed: true; receipt: Receipt }
  | { allowed: false; reason: RefusalReason; receipt: Receipt };

export function refusal(reason: RefusalReason): Decision {
  // Every reason that reaches a decision has a receipt; only log_not_writable has none, and it is not a decision.
  return { allowed: false, reason, receipt: receiptFor(reason) ?? "action" };
}

export function decideAction(user: UserAccess, action: Action, record: RecordFacts): Decision {
  if (user.roles.length === 0) return refusal("no_role");
  // F-018: decided before scope and level, so the answer never says anything about another user's row.
  if (isAnotherUsersRow(user, record)) return refusal("not_found");
  if (!canSee(user, record.scope, record.sensitivity)) return refusal(whyNotVisible(user, record));
  // F-016 CR-F016-02 A: a draft is its owner's alone; for anyone else it does not exist, whatever the role or action.
  if (isAnotherUsersDraft(user, record)) return refusal("not_found");
  if (isOwnDraft(user, action, record)) return refusal("own_draft");
  // F-014 CR-F014-04: the directory sync is the only writer of an internal person (ADR-F014-03), whatever the role.
  if (isDirectoryOwned(action, record)) return refusal("directory_owned");
  // F-025 CR-F025-01: an assessment is created by a current owner of its stakeholder and never changed or deleted.
  const assessmentDecision = record.table === ASSESSMENT_TABLE ? decideAssessmentAction(user, action, record) : undefined;
  if (assessmentDecision) return assessmentDecision;
  const granted = user.roles.some((role) => ROLE_RIGHTS[role][action].some((grant) => grantApplies(grant, user, record)));
  return granted ? { allowed: true, receipt: "action" } : refusal("action_not_allowed");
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

/** AM-03: an approver never approves a Position Version they submitted, whatever roles they hold (FR-005). */
function isOwnDraft(user: UserAccess, action: Action, record: RecordFacts): boolean {
  return action === "approve" && record.table === POSITION_VERSION_TABLE && record.submittedBy === user.hubUserId;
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
    case "in-review": return POSITION_TABLES.includes(record.table) && record.status === "in-review";
    case "position-version": return record.table === POSITION_VERSION_TABLE;
    case "while-elevated": return true; // the mark was checked above; visibility already limits it to the elevation
    case "unverified-stakeholder": return STAKEHOLDER_TABLES.includes(record.table) && record.verified === false;
    case "risk-escalation": return record.table === RISK_TABLE;
    case "personal-view": return record.table === PERSONAL_VIEW_TABLE;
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
