// The access decision for one action on one record (AM-01 to AM-04; FR-003 to FR-006, FR-038). Pure.
// The order is fixed: no role first (before the record is looked at), then visibility, then own draft, then the
// role-rights table. Every refusal carries the receipt of the dimension that decided it.
import { grantHeld, POSITION_TABLES, POSITION_VERSION_TABLE, ROLE_RIGHTS, STAKEHOLDER_TABLES, type Grant } from "./role-rights";
import type { UserAccess } from "./user-access";
import { canSee } from "./visibility";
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
}

/** The actions that would change a record; none of them is open to anyone on an internal person (F-014 FR-023). */
const CHANGING_ACTIONS: readonly Action[] = ["create", "edit", "delete"];
const PERSON_TABLE = "contact";
const RISK_TABLE = "srih_risk";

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
  if (!canSee(user, record.scope, record.sensitivity)) return refusal(whyNotVisible(user, record));
  if (isOwnDraft(user, action, record)) return refusal("own_draft");
  // F-014 CR-F014-04: the directory sync is the only writer of an internal person (ADR-F014-03), whatever the role.
  if (isDirectoryOwned(action, record)) return refusal("directory_owned");
  const granted = user.roles.some((role) => ROLE_RIGHTS[role][action].some((grant) => grantApplies(grant, user, record)));
  return granted ? { allowed: true, receipt: "action" } : refusal("action_not_allowed");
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
  }
}
