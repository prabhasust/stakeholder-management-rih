// The warehouse mock describes itself: its version, the interface it copies, rules WM-01 to WM-05 and what it leaves out
// (SIM-MCK-17, SIM-PRN-12). The approved text is specs/042-data-warehouse-database-and/mock-specifications/warehouse-mock.md.

export const MOCK_VERSION = "warehouse-mock 1.0.0";
export const WAREHOUSE_CONTRACT_PATH = "specs/042-data-warehouse-database-and/contracts/data-warehouse.openapi.yaml";

export interface WarehouseMockDescription {
  mockVersion: string;
  standsFor: string;
  copies: string;
  rules: Array<{ ruleId: string; summary: string }>;
  leftOut: string[];
  simulated: true;
}

const RULES: WarehouseMockDescription["rules"] = [
  { ruleId: "WM-01", summary: "Only an identity-mock token for the signed-in person with audience urn:srih:mock:warehouse and a seeded oid; otherwise 401. A seeded person with no hub role gets 403." },
  { ruleId: "WM-02", summary: "Every received field and row id is recorded with its data class before the body is validated." },
  { ruleId: "WM-03", summary: "A row is marked never-receive when its seed item is mustExclude, its level is restricted, its scope is ring-fenced, or it holds a field of class opinion." },
  { ruleId: "WM-04", summary: "A field whose class is not in the run's approvedDataClasses (default none) is marked class-not-approved." },
  { ruleId: "WM-05", summary: "Rows are held one per (loadId, sourceRecordId); the same loadId replaces that load's rows. failAfterRows n keeps n rows, then 503." },
];

// Mock specification section 6.
const LEFT_OUT: string[] = [
  "A real product's batch limits, staging and asynchronous completion.",
  "Row-level security for warehouse readers (DS-12).",
  "The real checksum or reconciliation method (DS-14).",
  "Real authentication and permissions (identity for work with no user present, OI-03).",
  "Processing location (NFR-ARC-02; the catalogue entry, OI-01).",
];

export function describeWarehouseMock(): WarehouseMockDescription {
  return {
    mockVersion: MOCK_VERSION,
    standsFor: "SYS-016 Data warehouse, a generic stand-in (A7); no product is named",
    copies: "SIM v1.5 section 5.10: POST /warehouse/loads and GET /warehouse/loads/{id}",
    rules: RULES.map((rule) => ({ ...rule })),
    leftOut: [...LEFT_OUT],
    simulated: true,
  };
}
