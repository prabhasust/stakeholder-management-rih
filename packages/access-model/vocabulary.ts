// The words of the access model, spelled once (data-model section 1; FR-001, FR-004, FR-033, FR-038).
// Every other file of the access model, the BFF and the tests use these names, so a value is never re-typed.

/** The nine security roles of FS section 2.2, in the order of contracts/role-identifiers.json (FR-033). */
export const ROLE_IDS = [
  "engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive",
  "hub_administrator", "compliance_reviewer", "support_admin",
] as const;
export type RoleId = (typeof ROLE_IDS)[number];

/** The six actions of FS-ACC-02 (FR-003). `delete` means archive (BRU-10). */
export type Action = "view" | "create" | "edit" | "approve" | "export" | "delete";

/**
 * The record-kind classes (FR-004, decision D5). `totals` (F-034 CR-01) is the whole-hub figures and results that only
 * the hub administrator sees: counts across every scope, so no ring-fence applies to them.
 */
export type KindClass = "business" | "report" | "configuration" | "technical" | "totals";

/** A scope a user can hold through a team group (decision D1). */
export type TeamScope = "network" | "retail-facing";
/** A record's scope: a team scope, or one only a record or link can hold (decision D1). */
export type Scope = TeamScope | "hub-wide" | "network-and-retail-facing";

/** The three sensitivity levels, lowest first (FS-ACC-04, setting access.sensitivityLevels). */
export const SENSITIVITY_LEVELS = ["general", "sensitive", "restricted"] as const;
export type Sensitivity = (typeof SENSITIVITY_LEVELS)[number];

/** What a refusal tells the person: the dimension that decided it (FR-038, research R-13). */
export type Receipt = "role" | "action" | "scope" | "sensitivity" | "field";

/** Why a request was refused. Internal only: never logged and never returned (Story 1 scenario 16, NFR-002). */
export type RefusalReason =
  | "no_role" | "action_not_allowed" | "own_draft" | "out_of_scope" | "below_clearance" | "not_found"
  | "hidden_field" | "settings_unusable" | "log_not_writable" | "scope_change_refused" | "self_grant_refused"
  // F-014 CR-F014-04: an internal person is owned by the directory; no role creates, edits or deletes one.
  | "directory_owned"
  // F-022 CR-F022-01 D and E: an open version or a never-approved position outside the user's audience is missing to them (receipt
  // `scope`, as `not_found`); a change while a version the user cannot see is open is a business refusal (receipt `action`).
  | "draft_audience" | "change_in_progress";

/**
 * What an access log entry records (FR-015, FR-016, FR-025, FR-030; `repair` is AM-16; `ai-query` is one question
 * asked of the assistant, F-019 CR-F019-02).
 */
export type LogAction =
  | "read" | "export" | "create" | "edit" | "archive" | "approve" | "scope-change" | "settings-change"
  | "log-read" | "job-action" | "repair" | "ai-query";

/** How the logged request ended (FR-017, research R-05). */
export type LogOutcome = "allowed" | "refused" | "failed" | "gap";

// Data-model section 1, receipt for each internal reason. Out of scope, below clearance and not found share one
// receipt, so a refusal never shows whether a record exists. log_not_writable has none: it is a failure, not a decision.
const RECEIPT_OF_REASON: Record<RefusalReason, Receipt | undefined> = {
  no_role: "role",
  settings_unusable: "role",
  action_not_allowed: "action",
  own_draft: "action",
  scope_change_refused: "action",
  self_grant_refused: "action",
  directory_owned: "action",
  change_in_progress: "action",
  draft_audience: "scope",
  out_of_scope: "scope",
  below_clearance: "scope",
  not_found: "scope",
  hidden_field: "field",
  log_not_writable: undefined,
};

/** The receipt a refusal reason gives (FR-038), or undefined for `log_not_writable`. */
export function receiptFor(reason: RefusalReason): Receipt | undefined {
  return RECEIPT_OF_REASON[reason];
}

/** Whether a level is at least another (general < sensitive < restricted). */
export function isAtLeast(level: Sensitivity, required: Sensitivity): boolean {
  return SENSITIVITY_LEVELS.indexOf(level) >= SENSITIVITY_LEVELS.indexOf(required);
}

/** The higher of two levels. */
export function higherOf(first: Sensitivity, second: Sensitivity): Sensitivity {
  return isAtLeast(first, second) ? first : second;
}
