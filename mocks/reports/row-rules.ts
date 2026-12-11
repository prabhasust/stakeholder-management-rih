// The reports mock's copy of the access rule, applied from the seed's row rules (F-027 data-model §6; RPT-02 to RPT-04;
// FR-039). The real service applies its own row-level security. This copy is early warning only, never proof
// (NFR-INT-11). The viewer's roles, scopes and clearances are read with the records mock's own reading of the seeded
// access settings, not with packages/access-model, so a test comparing the mock with the hub can catch a mistake.
import { accessOfGroups } from "../record-store/access-settings-copy";
import { rolesMayViewEntitySet, rolesOfGroups } from "../record-store/role-rights-copy";

export interface RowRule {
  ruleId: string;
  teamScope: "network" | "retail-facing" | "none";
  clearance: "general" | "sensitive" | "restricted" | "none";
  givesSensitivities: string[];
}

/** The rule of a viewer with no business role: it gives nothing. */
const NO_ACCESS_RULE_ID = "RR-NONE";
// Every table of the dataset holds business records, so one business table stands for all in the role step.
const A_BUSINESS_ENTITY_SET = "srih_interactions";

/** The seed's rules that apply to a viewer in these directory groups: one per team scope, at that scope's clearance. */
export function rulesOfViewer(groupIds: readonly string[], rules: readonly RowRule[]): RowRule[] {
  if (!rolesMayViewEntitySet(rolesOfGroups(groupIds), A_BUSINESS_ENTITY_SET)) {
    return rules.filter((rule) => rule.ruleId === NO_ACCESS_RULE_ID);
  }
  const { clearance } = accessOfGroups(groupIds);
  return rules.filter((rule) => rule.teamScope !== "none" && clearance[rule.teamScope] === rule.clearance);
}

/** Whether a viewer holding these rules is given a row of this scope and sensitivity. */
export function rulesGive(rules: readonly RowRule[], scope: string, sensitivity: string): boolean {
  // RPT-03: a restricted row is given to nobody, whatever the rules say.
  if (sensitivity === "restricted") return false;
  const applying = rules.filter((rule) => rule.givesSensitivities.includes(sensitivity));
  const gives = (teamScope: string) => applying.some((rule) => rule.teamScope === teamScope);

  if (scope === "hub-wide") return applying.length > 0;
  // RPT-04: a row of both team scopes needs both, each at the row's level (as the hub's own rule does).
  if (scope === "network-and-retail-facing") return gives("network") && gives("retail-facing");
  return gives(scope);
}
