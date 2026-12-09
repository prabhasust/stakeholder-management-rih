// The risk register's addresses (F-023 UI-02). Only a record id goes in an address; a typed keyword never does.
export const RISKS_PATH = "/risks";
export const NEW_RISK_PATH = "/risks/new";
/** The escalated list, as a link from elsewhere would open it. */
export const ESCALATED_PATH = "/risks?escalated=true&status=all";

export const riskPathOf = (id: string) => `/risks/${id}`;
export const editRiskPathOf = (id: string) => `/risks/${id}/edit`;

const RISK_PATH = /^\/risks\/([0-9a-f-]{36})(\/edit)?$/i;

export type RiskAddress = { page: "register" } | { page: "new" } | { page: "risk"; id: string } | { page: "edit"; id: string };

/** Which risk page an address shows, or undefined when there is none there (the shell's not found). */
export function riskPageOf(path: string): RiskAddress | undefined {
  if (path === RISKS_PATH) return { page: "register" };
  if (path === NEW_RISK_PATH) return { page: "new" };
  const risk = RISK_PATH.exec(path);
  if (!risk) return undefined;
  return { page: risk[2] === undefined ? "risk" : "edit", id: risk[1] };
}
