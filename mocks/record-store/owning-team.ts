// The owning team the records mock sets on a record as `_ownerid_value` (FR-009, FR-021; F-006 data-model section 10,
// "record owner = owning team"). The store sets it from the record's scope and sensitivity; the hub never sends it.
// Its own file so the store (seeded rows), the create rule and the scope-change action (RS-14) share one rule without
// importing each other.
import { owningTeamGroupOf } from "./access-settings-copy";
import { scopeKeyOf, sensitivityKeyOf } from "./columns";

type ColumnValues = Record<string, unknown>;

const SENSITIVITY_ORDER = ["general", "sensitive", "restricted"];
const SCOPE_ORDER = ["network", "retail-facing", "network-and-retail-facing", "hub-wide"];

// F-005's fixed placeholder team per (scope, sensitivity). Kept for `hub-wide` and `network-and-retail-facing`
// records, which have no owning-team row in the settings (data-model section 10: not covered, an open item).
function placeholderTeamOf(scope: string, sensitivity: string): string {
  return `00000000-0000-4000-9000-0000000000${SCOPE_ORDER.indexOf(scope)}${SENSITIVITY_ORDER.indexOf(sensitivity)}`;
}

/**
 * The owning team of a record: for `network` or `retail-facing`, the group the seeded `identity.hubGroupClearances`
 * names for its (scope, level); otherwise, or when the settings name none, F-005's placeholder team.
 */
export function owningTeamOf(columns: ColumnValues): string {
  const scope = scopeKeyOf(columns.srih_scope) ?? "";
  const sensitivity = sensitivityKeyOf(columns.srih_sensitivity) ?? "";
  return owningTeamGroupOf(scope, sensitivity) ?? placeholderTeamOf(scope, sensitivity);
}
