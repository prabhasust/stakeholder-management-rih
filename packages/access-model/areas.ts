// The allowed-areas answer (FR-007; data-model section 4, **Proposal** DEC-F006-11). It lets the web app hide what a
// user cannot use; the service still decides every request. Worked out from the role-rights table only. Pure.
import { grantCoversTable, grantHeld, ROLE_RIGHTS } from "./role-rights";
import type { UserAccess } from "./user-access";
import type { Action, KindClass } from "./vocabulary";

/** The FS section 9.4 screens that need `view` on business records (S1 to S17, S19, S21). */
export const BUSINESS_AREAS = [
  "home", "capture-inbox", "stakeholders", "person", "organisation", "interaction", "timeline", "commitments",
  "issues", "positions", "risks", "accountability", "priority-map", "dashboards", "briefing-pack", "ask",
  "data-quality", "migration-review", "activity-feed", "policy-watch",
] as const;

const CLASSES: readonly KindClass[] = ["business", "report", "configuration", "technical", "totals"];
const ACTIONS: readonly Action[] = ["view", "create", "edit", "approve", "export", "delete"];

export interface AllowedAreas {
  areas: string[];
  /** For each class, the actions the user holds somewhere in it, in the order of ACTIONS. */
  actions: Record<KindClass, Action[]>;
}

export function areasFor(user: UserAccess): AllowedAreas {
  const actions = actionsByClass(user);
  const holds = (kindClass: KindClass, action: Action): boolean => actions[kindClass].includes(action);
  const areas: string[] = [];
  if (holds("business", "view")) areas.push(...BUSINESS_AREAS);
  if (user.roles.length > 0) areas.push("profile");
  if (holds("configuration", "edit")) areas.push("admin");
  if (holds("report", "view")) areas.push("access-log");
  if (holds("technical", "view")) areas.push("operations");
  return { areas, actions };
}

/**
 * Every action any of the user's roles grants on each class, whatever record condition the grant carries. A
 * `while-elevated` grant counts only while the request is elevated (CR-F009-04).
 */
function actionsByClass(user: UserAccess): Record<KindClass, Action[]> {
  const result = { business: [], report: [], configuration: [], technical: [], totals: [] } as Record<KindClass, Action[]>;
  for (const kindClass of CLASSES) {
    result[kindClass] = ACTIONS.filter((action) =>
      user.roles.some((role) => ROLE_RIGHTS[role][action].some((grant) => grant.kindClass === kindClass && grantCoversTable(grant, undefined) && grantHeld(grant, user))));
  }
  return result;
}
