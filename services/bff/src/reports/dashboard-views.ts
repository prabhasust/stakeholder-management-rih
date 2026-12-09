// F-027: which views each role opens, and which one a viewer lands on (data-model section 1.1; FR-001, FR-002). The
// mapping is data: no code elsewhere branches on a role name.
import { ROLE_RIGHTS, type RoleId, type UserAccess } from "../../../../packages/access-model";
import type { ViewId } from "./report-types";

const VIEWS_OF_ROLE: Record<RoleId, readonly ViewId[]> = {
  executive: ["executive", "board"],
  se_lead: ["executive", "board", "engager"],
  engager: ["engager"],
  relationship_owner: ["engager"],
  approver: ["engager"],
  data_steward: ["engager"],
  hub_administrator: [],
  compliance_reviewer: [],
  support_admin: [],
};

/** The order of the tabs, and the views a viewer lands on, best first. */
const TAB_ORDER: readonly ViewId[] = ["executive", "board", "engager"];
const LANDING_ORDER: readonly ViewId[] = ["executive", "engager"];

export interface DashboardsAccess {
  landingView: ViewId;
  views: ViewId[];
  mayExport: boolean;
  mayProduceBoardPack: boolean;
}

export function viewsOf(user: UserAccess): ViewId[] {
  const opened = new Set(user.roles.flatMap((role) => VIEWS_OF_ROLE[role]));
  return TAB_ORDER.filter((view) => opened.has(view));
}

/** The right to export business records, whoever's they are (data-model section 7; Q4). */
function mayExportBusiness(user: UserAccess): boolean {
  return user.roles.some((role) => ROLE_RIGHTS[role].export.some((grant) => grant.kindClass === "business" && grant.condition === "any"));
}

/** Undefined for a viewer whose roles open no dashboard: the caller refuses the request. */
export function dashboardsAccessOf(user: UserAccess): DashboardsAccess | undefined {
  const views = viewsOf(user);
  const landingView = LANDING_ORDER.find((view) => views.includes(view));
  if (landingView === undefined) return undefined;
  const mayExport = mayExportBusiness(user);
  return { landingView, views, mayExport, mayProduceBoardPack: mayExport && views.includes("board") };
}
