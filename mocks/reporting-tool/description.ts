// The reporting mock describes itself: its version, the interface it copies, rules WM-01 to WM-04 and WM-06 and what it
// leaves out (SIM-MCK-17). The approved text is specs/042-data-warehouse-database-and/mock-specifications/reporting-mock.md.

export const MOCK_VERSION = "reporting-mock 1.0.0";
export const REPORTING_CONTRACT_PATH = "specs/042-data-warehouse-database-and/contracts/reporting-tool.openapi.yaml";

export interface ReportingMockDescription {
  mockVersion: string;
  standsFor: string;
  copies: string;
  rules: Array<{ ruleId: string; summary: string }>;
  leftOut: string[];
  simulated: true;
}

const RULES: ReportingMockDescription["rules"] = [
  { ruleId: "WM-01", summary: "Only an identity-mock token for the signed-in person with audience urn:srih:mock:reporting and a seeded oid; otherwise 401. A seeded person with no hub role gets 403." },
  { ruleId: "WM-02", summary: "Every received field and row id is recorded with its data class before the body is validated." },
  { ruleId: "WM-03", summary: "A row is marked never-receive when its seed item is mustExclude, its level is restricted, its scope is ring-fenced, or it holds a field of class opinion." },
  { ruleId: "WM-04", summary: "A field whose class is not in the run's approvedDataClasses (default none) is marked class-not-approved. A row outside the report's audience (Network, General) is marked outside-audience." },
  { ruleId: "WM-06", summary: "A push replaces the dataset's rows, one per rowId. The report is ready after a push with a row and no_data after an empty one." },
];

// Mock specification section 6.
const LEFT_OUT: string[] = [
  "The real tool's own sharing and row-level security for report viewers (FS-RPT-04 evidence comes from the real tool).",
  "Refresh timing and asynchronous status: the status is exact the moment a push ends.",
  "Real limits, latency and processing location (NFR-PERF-10, NFR-ARC-02; OI-01).",
  "The report page the link points to: the link is a string, and nothing serves it.",
];

export function describeReportingMock(): ReportingMockDescription {
  return {
    mockVersion: MOCK_VERSION,
    standsFor: "SYS-026 Reporting tool, a generic stand-in (A7); no product is named",
    copies: "SIM v1.5 section 5.12: POST /reporting/datasets/{datasetId}/rows and GET /reporting/reports/{reportId}",
    rules: RULES.map((rule) => ({ ...rule })),
    leftOut: [...LEFT_OUT],
    simulated: true,
  };
}
