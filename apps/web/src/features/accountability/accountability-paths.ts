// F-026 T033 (FR-006, FR-008; contracts/accountability-screens-ui.md UI-02): the view's addresses. The filters are kept
// in the address so a view can be saved and shared; only ids and fixed words go in it, never a typed keyword or a name.
// `view=list` is the contract's `arrange=owner`, `view=board` the board door, and `view=table` is `arrange=column`.
import { featurePageOf } from "../../shared/shell/feature-pages";
import { commitmentPathOf } from "../commitments/commitment-paths";
import { riskPathOf } from "../risks/risk-paths";
import type { components } from "./accountability-types";

type Schemas = components["schemas"];
export type StatusFilter = Schemas["AccountabilityStatusFilter"];
export type BoardColumnName = Schemas["AccountabilityColumn"];
export type ViewKind = "list" | "board" | "table";

export const ACCOUNTABILITY_PATH = "/accountability";

/** What the address asks for. */
export interface AccountabilityAddress {
  view: ViewKind;
  owner?: string;
  stakeholder?: string;
  stakeholderKind?: "person" | "organisation";
  role?: string;
  status?: StatusFilter;
  column?: BoardColumnName;
}

const STATUSES: readonly string[] = ["all-open", "open", "in-progress", "overdue", "due-soon", "closed", "all"];
const COLUMNS: readonly string[] = ["open", "in-progress", "overdue", "closed"];

/** The address's view and filters; a value outside the allowed words is left out, and the backend checks ids. */
export function addressOf(search: string): AccountabilityAddress {
  const query = new URLSearchParams(search);
  const text = (name: string) => query.get(name) ?? undefined;
  const view = text("view");
  const kind = text("stakeholderKind");
  return {
    view: view === "board" || view === "table" ? view : "list",
    owner: text("owner"),
    stakeholder: text("stakeholder"),
    stakeholderKind: kind === "person" || kind === "organisation" ? kind : undefined,
    role: text("role"),
    status: STATUSES.includes(text("status") ?? "") ? (text("status") as StatusFilter) : undefined,
    column: COLUMNS.includes(text("column") ?? "") ? (text("column") as BoardColumnName) : undefined,
  };
}

/** The view's address for these filters. The defaults (list, all open) are not written. */
export function pathOf(address: AccountabilityAddress): string {
  const query = new URLSearchParams();
  if (address.view !== "list") query.set("view", address.view);
  for (const name of ["owner", "stakeholder", "stakeholderKind", "role", "status", "column"] as const) {
    const value = address[name];
    if (value !== undefined && !(name === "status" && value === "all-open")) query.set(name, value);
  }
  const text = query.toString();
  return text === "" ? ACCOUNTABILITY_PATH : `${ACCOUNTABILITY_PATH}?${text}`;
}

/**
 * The page an item opens: a commitment's (F-021) or a risk's (F-023). An issue opens only once a feature has registered a
 * page for issues (F-022); until then it is not a link (FR-008).
 */
export function itemPathOf(type: Schemas["AccountabilityItemType"], id: string): string | undefined {
  if (type === "commitment") return commitmentPathOf(id);
  if (type === "risk") return riskPathOf(id);
  return featurePageOf("issues") === undefined ? undefined : `/issues/${id}`;
}
