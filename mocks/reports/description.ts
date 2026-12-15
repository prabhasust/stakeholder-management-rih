// The reports mock describes itself: its version, the interface it copies, rules RPT-01 to RPT-12, the row rules it
// holds, what it leaves out and that it sends no change notifications (FR-040, SIM-M365-03, SIM-M365-05, SIM-MCK-17).
// The approved text is specs/027-dashboards-and-role-based/mock-specification.md.
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { VENDOR_CONTRACT_PATH } from "../../connectors/reports/mapping";
import type { RowRule } from "./row-rules";

export const MOCK_VERSION = "1.0.0";

export interface ReportsMockDescription {
  mockVersion: string;
  copies: string;
  contractVersion: string;
  rules: Array<{ ruleId: string; summary: string }>;
  rowRules: RowRule[];
  leftOut: string[];
  changeNotifications: string;
  simulated: true;
}

const RULES: ReportsMockDescription["rules"] = [
  { ruleId: "RPT-01", summary: "Every call needs a mock JWT of the run's identity and the run credential; a real token is refused 401." },
  { ruleId: "RPT-02", summary: "Only the rows the viewer's row rules give are returned; a viewer with no business role gets an empty table." },
  { ruleId: "RPT-03", summary: "No rule gives a restricted row; the seed's restricted plant rows are never returned." },
  { ruleId: "RPT-04", summary: "A network-and-retail-facing row needs both team scopes at the row's level." },
  { ruleId: "RPT-05", summary: "executeQueries accepts only EVALUATE '<Table>' for a table of the dataset; any other query is 400." },
  { ruleId: "RPT-06", summary: "An unknown group, report or dataset id is 404 with the vendor error body." },
  { ruleId: "RPT-07", summary: "More rows than the run's row cap (default 100,000) is 400 with the vendor error body." },
  { ruleId: "RPT-08", summary: "The refresh status is the seed's last refresh, Completed; a scenario can set it to Failed." },
  { ruleId: "RPT-09", summary: "Every request is logged by time, viewer id, request id, operation, table, outcome and row count, never row content." },
  { ruleId: "RPT-10", summary: "Every field received is recorded by name and data class, never its value." },
  { ruleId: "RPT-11", summary: "Fault modes: down 503, slow 10,000 ms, throttled 429 with Retry-After, bad_data a malformed body, duplicate a row twice." },
  { ruleId: "RPT-12", summary: "Reset returns the seed state and empty logs; a seed of another pack version is refused at start." },
];

// Mock specification "What it leaves out" (SIM-M365-05).
const LEFT_OUT: string[] = [
  "Drawing reports: report details and rows only, never a rendered report.",
  "Real row-level security and the workspace-role bypass.",
  "Speed and capacity behaviour with security applied.",
  "The Power BI theme.",
  "Export files: export through the service is not used.",
  "Change notifications.",
  "Paging: Execute Queries has none.",
  "Other DAX queries.",
  "The real refresh pipeline from Dataverse.",
  "Real limits on rows and requests.",
];

const CHANGE_NOTIFICATIONS = "The mock sends no change notifications, as the real service sends none to the hub for these reads (SIM-M365-03).";

/** The mock's description; the contract version and the copied interface are read from the contract file. */
export function describeReportsMock(rowRules: readonly RowRule[]): ReportsMockDescription {
  const contract = parse(readFileSync(VENDOR_CONTRACT_PATH, "utf8")) as { info: { version: string; "x-copies-interface": string } };
  return {
    mockVersion: MOCK_VERSION,
    copies: contract.info["x-copies-interface"],
    contractVersion: contract.info.version,
    rules: RULES.map((rule) => ({ ...rule })),
    rowRules: structuredClone([...rowRules]),
    leftOut: [...LEFT_OUT],
    changeNotifications: CHANGE_NOTIFICATIONS,
    simulated: true,
  };
}
