// RS-09 and RS-10 of the records mock, judged per seeded user (FR-029, FR-024, NFR-RF-01,
// FS-ACC-03 to FS-ACC-05). A copy of the access rule, so it is early warning only (NFR-INT-11):
// evidence for access rules comes from the real store.
import type { SeededHubUser } from "../shared/persona";
import { columnClass, columnOfCanonical, entitySetOfTable, OPINION_CLASS, type Sensitivity } from "./columns";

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
}

function isClearedFor(user: SeededHubUser, sensitivity: Sensitivity): boolean {
  return CLEARANCE_ORDER.indexOf(user.clearance) >= CLEARANCE_ORDER.indexOf(sensitivity);
}

function holdsScope(user: SeededHubUser, scope: string): boolean {
  const heldScopes: string[] = user.scopes;
  if (scope === HUB_WIDE) return true;
  // A link that spans both scopes is seen only by a user who holds both (decision Q8).
  if (scope === NETWORK_AND_RETAIL_FACING) return heldScopes.includes("network") && heldScopes.includes("retail-facing");
  return heldScopes.includes(scope);
}

/** RS-09: a user sees a record only if they hold its scope and are cleared to its sensitivity. */
export function canUserSee(user: SeededHubUser, scope: string, sensitivity: Sensitivity): boolean {
  return isClearedFor(user, sensitivity) && holdsScope(user, scope);
}

/** RS-09 for a stored record. A record with no scope or no sensitivity is seen by nobody (fail closed). */
export function canSeeRow(user: SeededHubUser, access: RowAccess): boolean {
  if (access.scope === undefined || access.sensitivity === undefined) return false;
  return canUserSee(user, access.scope, access.sensitivity);
}

/** RS-10: only a user with the column profile reads `opinion` columns. */
export function canReadOpinionColumns(user: SeededHubUser): boolean {
  return user.hasOpinionColumnProfile;
}

// The class of the field an AI suggestion is about (`srih_targetrecord` is `<table>:<id>`, `srih_field` a canonical name).
function classOfSuggestionTarget(values: ColumnValues): string | undefined {
  const table = String(values.srih_targetrecord ?? "").split(":")[0];
  const entitySet = table ? entitySetOfTable(table) : undefined;
  const column = entitySet ? columnOfCanonical(entitySet, String(values.srih_field ?? "")) : undefined;
  return entitySet && column ? columnClass(entitySet, column) : undefined;
}

/**
 * RS-10 for one column: whether its value is hidden (returned as `null`) from this user. An AI suggestion's
 * value takes the class of the field it targets, so it is hidden when that field is an opinion field.
 */
export function isColumnHiddenFrom(user: SeededHubUser, entitySet: string, column: string, rowValues?: ColumnValues): boolean {
  if (canReadOpinionColumns(user)) return false;
  const dataClass = columnClass(entitySet, column);
  if (dataClass === OPINION_CLASS) return true;
  return dataClass === BY_TARGET_FIELD_CLASS && rowValues !== undefined && classOfSuggestionTarget(rowValues) === OPINION_CLASS;
}
