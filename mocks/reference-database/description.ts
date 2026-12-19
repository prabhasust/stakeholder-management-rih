// The database mock describes itself: its version, the interface it copies, rules WM-01 and DB-01 to DB-03 and what it
// leaves out (SIM-MCK-17). The approved text is specs/042-data-warehouse-database-and/mock-specifications/database-mock.md.

export const MOCK_VERSION = "database-mock 1.0.0";
export const DATABASE_CONTRACT_PATH = "specs/042-data-warehouse-database-and/contracts/reference-database.openapi.yaml";

export interface DatabaseMockDescription {
  mockVersion: string;
  standsFor: string;
  copies: string;
  rules: Array<{ ruleId: string; summary: string }>;
  leftOut: string[];
  simulated: true;
}

const RULES: DatabaseMockDescription["rules"] = [
  { ruleId: "WM-01", summary: "Only an identity-mock token for the signed-in person with audience urn:srih:mock:database and a seeded oid; otherwise 401. A seeded person with no hub role gets 403." },
  { ruleId: "DB-01", summary: "Only rows the token's person may see by scope and level are returned. The test-only run setting accessFilterOff turns this off." },
  { ruleId: "DB-02", summary: "Only the contract's two paths and two named queries; free text, an unknown name and an undeclared parameter are 400." },
  { ruleId: "DB-03", summary: "Cursors are per run; one from another run or from before a reset is 400 cursor_unknown." },
];

// Mock specification section 6.
const LEFT_OUT: string[] = [
  "A real query engine, real schema and real cursor lifetime.",
  "Real latency and limits.",
  "The database's own permission model: DB-01 is a copy (CF-21).",
  "Processing location (NFR-ARC-02; OI-01).",
];

export function describeDatabaseMock(): DatabaseMockDescription {
  return {
    mockVersion: MOCK_VERSION,
    standsFor: "SYS-025 Database, a generic stand-in (A7); no product is named",
    copies: "SIM v1.5 section 5.11: GET /db/reference/{table} and POST /db/queries/{name}",
    rules: RULES.map((rule) => ({ ...rule })),
    leftOut: [...LEFT_OUT],
    simulated: true,
  };
}
