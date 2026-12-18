// RS-09 and RS-10 of the records mock, judged per seeded user (FR-029, FR-024, NFR-RF-01, FS-ACC-03 to FS-ACC-05),
// as changed by F-006 (data-model section 10; FR-009, FR-010, FR-026, SIM-MCK-16): a user's scopes, per-scope
// clearance and column profile are worked out from the persona's groups and the seeded settings
// (access-settings-copy.ts), and the hidden fields are those `access.hiddenFields` names. A copy of the access rule,
// so it is early warning only (NFR-INT-11): evidence for access rules comes from the real store.
import type { SeededHubUser } from "../shared/persona";
import { accessOfGroups, hiddenFields } from "./access-settings-copy";
import { canonicalFieldOf, columnClass, type Sensitivity } from "./columns";
import { rolesMayViewEntitySet, rolesOfGroups } from "./role-rights-copy";

const BY_TARGET_FIELD_CLASS = "by-target-field";
/** The columns of one row, by name (the same shape as store.ts's ColumnValues; not imported, to keep the files apart). */
type ColumnValues = Record<string, unknown>;

const CLEARANCE_ORDER: readonly Sensitivity[] = ["general", "sensitive", "restricted"];
const HUB_WIDE = "hub-wide";
const NETWORK_AND_RETAIL_FACING = "network-and-retail-facing";

/** The two values RS-09 judges. Either is missing on a record that was saved without it. */
export interface RowAccess {
  scope?: string;
  sensitivity?: Sensitivity;
  /** The row's table, so the role step can find its class (T046). */
  entitySet?: string;
}

/**
 * The user as RS-09 and RS-10 judge them: scopes, per-scope clearance, hub-wide clearance and column profile worked
 * out from the persona's groups and the seeded settings (data-model section 6), replacing the persona's own values.
 * The server applies a test's access changes after this, so a test hook still changes what one run sees.
 */
export function withSettingsAccess(user: SeededHubUser): SeededHubUser {
  return { ...user, ...accessOfGroups(user.groupIds) };
}

const isAtLeast = (level: Sensitivity | undefined, required: Sensitivity): boolean =>
  level !== undefined && CLEARANCE_ORDER.indexOf(level) >= CLEARANCE_ORDER.indexOf(required);

/**
 * Whether the user is cleared to the record's sensitivity for the record's scope (data-model §6): the clearance held
 * for that scope; the hub-wide clearance for `hub-wide`; both scopes for a link that spans both (decision Q8). A
 * scope the user does not hold has no clearance, so it is refused.
 */
function isClearedFor(user: SeededHubUser, scope: string, sensitivity: Sensitivity): boolean {
  if (scope === HUB_WIDE) return isAtLeast(user.hubWideClearance, sensitivity);
  if (scope === NETWORK_AND_RETAIL_FACING) return isAtLeast(user.clearance.network, sensitivity) && isAtLeast(user.clearance["retail-facing"], sensitivity);
  if (scope === "network" || scope === "retail-facing") return user.scopes.includes(scope) && isAtLeast(user.clearance[scope], sensitivity);
  return false;
}

/** RS-09: a user sees a record only if they hold its scope and are cleared to its sensitivity for that scope. */
export function canUserSee(user: SeededHubUser, scope: string, sensitivity: Sensitivity): boolean {
  return isClearedFor(user, scope, sensitivity);
}

/**
 * RS-09 with the role step (T046; FR-004, FR-006): one of the user's roles, worked out from their groups and the seeded
 * `identity.hubGroupRoles`, must allow `view` on the table's class, and the user must be cleared to the record.
 */
export function canSeeRecord(user: SeededHubUser, entitySet: string, scope: string, sensitivity: Sensitivity): boolean {
  return rolesMayViewEntitySet(rolesOfGroups(user.groupIds), entitySet) && canUserSee(user, scope, sensitivity);
}

/** RS-09 for a stored record. A record with no scope or no sensitivity is seen by nobody (fail closed). */
export function canSeeRow(user: SeededHubUser, access: RowAccess): boolean {
  if (access.scope === undefined || access.sensitivity === undefined) return false;
  if (access.entitySet !== undefined) return canSeeRecord(user, access.entitySet, access.scope, access.sensitivity);
  return canUserSee(user, access.scope, access.sensitivity);
}

/** RS-10: only a user whose roles hold a column-profile role reads the hidden fields. */
export function canReadOpinionColumns(user: SeededHubUser): boolean {
  return user.holdsColumnProfile;
}

/** Whether `access.hiddenFields` names this column of this table (RS-10 as changed; also never searched). */
export function isHiddenField(entitySet: string, column: string): boolean {
  const field = canonicalFieldOf(entitySet, column);
  return field !== undefined && hiddenFields().includes(field);
}

/**
 * F-021 (CR-F021-01 part C, OI-F021-06): the closure note of a commitment's history row is secured the way the commitment's
 * description is. The seeded `access.hiddenFields` does not name it, so the mock hides it from every user without the
 * column profile, the most restrictive reading. The door applies the finer rule (masked whenever `description` is hidden).
 */
function isClosureNoteOfHistory(entitySet: string, column: string): boolean {
  return entitySet === "srih_commitmenthistories" && column === "srih_closurenote";
}

// The field an AI suggestion is about: `srih_targetrecord` is `<table>:<id>` and `srih_field` a canonical field name.
function isSuggestionAboutHiddenField(values: ColumnValues): boolean {
  const table = String(values.srih_targetrecord ?? "").split(":")[0];
  const field = String(values.srih_field ?? "");
  // F-020 (data-model 3.1): sentiment stays an opinion and is secured, whatever the settings list (the most restrictive reading).
  if (field === "sentiment") return true;
  // The setting writes the table in camel case (`captureItem.noteText`), the log in kebab case (`capture-item`).
  const camelTable = table.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
  return hiddenFields().includes(`${camelTable}.${field}`);
}

/**
 * RS-10 for one column: whether its value is hidden (returned as `null`) from this user. An AI suggestion's
 * value takes the class of the field it targets, so it is hidden when that field is a hidden field.
 */
export function isColumnHiddenFrom(user: SeededHubUser, entitySet: string, column: string, rowValues?: ColumnValues): boolean {
  if (canReadOpinionColumns(user)) return false;
  if (isHiddenField(entitySet, column) || isClosureNoteOfHistory(entitySet, column)) return true;
  return columnClass(entitySet, column) === BY_TARGET_FIELD_CLASS && rowValues !== undefined && isSuggestionAboutHiddenField(rowValues);
}
