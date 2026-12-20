// F-033 T067 (TS-25, TS-27 write part; FR-034, FR-038, FR-040, NFR-INT-08, US4-s9, US4-s10, SC-008): CON-07's write path against the
// workbooks mock. A table written by `writeListTable` and read by `readTable` differs in no row and no value; a text that could run
// as a formula is written with a leading `'` and read back without it; `replaceExisting: false` with the file present is a conflict
// with nothing written; a failure part way is `outcome_unknown`; a planted `sensitive` column is dropped and named and its header
// never reaches the mock; more than 10,000 rows is refused; the operations have no delete and no path outside the user's own drive.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createExcelWorkbooksConnector, type ExcelWorkbooksConnector } from "../../connectors/excel-workbooks";
import { blankWorkbook } from "../../connectors/excel-workbooks/blank-workbook";
import type { AllowedColumn, CallContext, CellValue, WriteListRequest } from "../../connectors/excel-workbooks/port";
import { createRequestContext, type ConnectorDiagnostic } from "../../connectors/shared/request-context";
import { createExcelWorkbooksMock, type ExcelWorkbooksMock } from "../../mocks/excel-workbooks/server";
import { MockRunManager } from "../../mocks/shared/run-manager";

const manager = new MockRunManager(100);
const diagnostics: ConnectorDiagnostic[] = [];
let mock: ExcelWorkbooksMock;
let connector: ExcelWorkbooksConnector;
let tokens: Record<string, string>;
let runId: string;
let close: () => Promise<void>;
let owner: string;
let other: string;

const contextFor = (userId: string, token: string | undefined = tokens[userId]): CallContext => ({
  identity: { kind: "signed-in", reference: userId }, userToken: token ?? "", requestContext: createRequestContext(),
});

const PATH = "Exports/Stakeholders.xlsx";
const COLUMNS = [
  { header: "Name", dataClass: "general" }, { header: "Count", dataClass: "general" }, { header: "Active", dataClass: "general-personal" }, { header: "Note", dataClass: "general" },
];
const ALLOWED: AllowedColumn[] = COLUMNS;
const ABOUT: Array<[string, string]> = [["List", "Stakeholders"], ["Exported", "2026-12-10"]];

/** Rows that use every kind of value: text, a whole and a fractional number, true and false, and nothing. */
function rowsOf(count: number): CellValue[][] {
  return Array.from({ length: count }, (_value, index) => [`Person ${index}`, index % 2 === 0 ? index : index + 0.5, index % 3 === 0, index % 5 === 0 ? null : `note ${index}`]);
}

const request = (rows: CellValue[][], extra: Partial<WriteListRequest> = {}): WriteListRequest => ({ path: PATH, list: { columns: COLUMNS, rows }, about: ABOUT, replaceExisting: true, ...extra });
const operationsSoFar = () => mock.requestLog(runId).map((entry) => entry.operation);

beforeAll(async () => {
  mock = createExcelWorkbooksMock({ manager, blankWorkbookSha256: createHash("sha256").update(blankWorkbook()).digest("hex") });
  const listening = await mock.listen(0);
  close = listening.close;
  ({ tokens, runId } = mock.createRun());
  [owner, other] = Object.keys(tokens);
  connector = createExcelWorkbooksConnector({
    environment: "developer", mode: "simulated", simulatedUrl: `${listening.url}/v1.0`, processingLocation: "Australia",
    caCertificatePem: listening.certificatePem, onDiagnostic: (diagnostic) => diagnostics.push(diagnostic),
  });
});
afterAll(async () => { await close(); });
// A reset also clears the mock's 30-requests-a-second throttle, so one test's calls never slow the next.
beforeEach(() => { mock.resetRun(runId); diagnostics.length = 0; });

describe("the round trip (TS-25, IT-108, SC-008)", () => {
  it.each([1, 500, 2_000])("fr_034 %i rows written are read back with no row and no value different, strings, numbers, booleans and nulls", async (count) => {
    const rows = rowsOf(count);
    const written = await connector.writeListTable(contextFor(owner), request(rows));
    expect(written.status).toBe("success");
    if (written.status !== "success") return;
    // The drive's open address comes back, and only because it is an https address (the mock's is https://files.example.invalid/...).
    expect(written.value).toEqual({ path: PATH, rowCount: count, omittedColumns: [], openUrl: expect.stringMatching(/^https:\/\//) });

    const read = await connector.readTable(contextFor(owner), PATH, "SRIHList", ALLOWED);
    expect(read.status).toBe("success");
    if (read.status !== "success") return;
    expect(read.value.columns).toEqual(COLUMNS.map((column) => column.header));
    expect(read.value.rows.map((row) => row.values)).toEqual(rows);
    const about = await connector.readTable(contextFor(owner), PATH, "SRIHAbout", [{ header: "item", dataClass: "general" }, { header: "value", dataClass: "general" }]);
    expect(about.status === "success" && about.value.rows.map((row) => row.values)).toEqual(ABOUT);
  }, 60_000);

  it("fr_034 10,000 rows are written, all of them, in one workbook session; a table that large is more than readTable reads", async () => {
    const written = await connector.writeListTable(contextFor(owner), request(rowsOf(10_000)));
    expect(written.status).toBe("success");
    const [file] = mock.drive(runId, owner).filter((item) => item.path === PATH);
    // Header and rows of four columns (an empty cell is written as null, so it counts), then the About table: three rows of two.
    expect(file.cellCount).toBe(10_001 * 4 + 3 * 2);
    expect(file.tableCount).toBe(2);
    expect(operationsSoFar().filter((operation) => operation === "createSession")).toHaveLength(1);
    expect(operationsSoFar().filter((operation) => operation === "closeSession")).toHaveLength(1);
    const read = await connector.readTable(contextFor(owner), PATH, "SRIHList", ALLOWED);
    expect(read.status === "failure" && [read.error.category, read.error.ruleId]).toEqual(["bad_data", "too_large"]);
  }, 120_000);

  it("fr_034 a second write over the file leaves the new list only, with the table sized to it", async () => {
    await connector.writeListTable(contextFor(owner), request(rowsOf(30)));
    const second = await connector.writeListTable(contextFor(owner), request(rowsOf(4)));
    expect(second.status).toBe("success");
    const read = await connector.readTable(contextFor(owner), PATH, "SRIHList", ALLOWED);
    expect(read.status === "success" && read.value.rows.map((row) => row.values)).toEqual(rowsOf(4));
    // The blank workbook is uploaded once: the second write found the file.
    expect(operationsSoFar().filter((operation) => operation === "createWorkbookFile")).toHaveLength(1);
  }, 60_000);
});

describe("a text that could run as a formula (threat T-04)", () => {
  const FORMULAS = ["=1+1", "+44 20 7946 0000", "-5 degrees", "@mention", "plain text"];

  it("fr_038 is written with a leading ' and read back without it", async () => {
    const rows = FORMULAS.map((text) => [text, 1, true, null]);
    expect((await connector.writeListTable(contextFor(owner), request(rows))).status).toBe("success");
    const read = await connector.readTable(contextFor(owner), PATH, "SRIHList", ALLOWED);
    expect(read.status === "success" && read.value.rows.map((row) => row.values[0])).toEqual(FORMULAS);

    // What is in the workbook itself, asked of the mock's own route: the formula-like texts carry the ' and the plain one does not.
    const [file] = mock.drive(runId, owner).filter((item) => item.path === PATH);
    const raw = await connector.client.send({
      method: "GET", path: `/me/drive/items/${encodeURIComponent(file.id)}/workbook/tables/SRIHList/rows`, query: { $top: "10", $skip: "0" },
      token: tokens[owner], tokenKind: "delegated", requestIdentifier: "raw-check", attemptTimeoutMilliseconds: 5_000,
    });
    const stored = (raw.body as { value: Array<{ values: CellValue[][] }> }).value.map((row) => row.values[0][0]);
    expect(stored).toEqual(["'=1+1", "'+44 20 7946 0000", "'-5 degrees", "'@mention", "plain text"]);
  });
});

describe("replacing a workbook that is there", () => {
  it("fr_034 replaceExisting false with the file present is a conflict, and nothing is written", async () => {
    mock.placeTable(runId, owner, PATH, { sheet: "List", name: "Mine", columns: ["A"], rows: [["keep me"]] });
    const before = mock.drive(runId, owner).find((item) => item.path === PATH);
    const logBefore = mock.requestLog(runId).length;
    const result = await connector.writeListTable(contextFor(owner), request(rowsOf(3), { replaceExisting: false }));
    expect(result.status === "failure" && result.error.category).toBe("conflict");
    expect(mock.drive(runId, owner).find((item) => item.path === PATH)).toEqual(before);
    // The only request was the look for the file: no upload, no session, no write.
    expect(mock.requestLog(runId).slice(logBefore).map((entry) => entry.operation)).toEqual(["getItemByPath"]);
  });

  it("fr_034 a failure part way is a timeout with the rule outcome_unknown, because the workbook may be part-written", async () => {
    // A table the user made that reaches past the 60 columns the connector clears is still there, so the new table cannot be added.
    mock.placeTable(runId, owner, PATH, { sheet: "List", name: "Wide", columns: Array.from({ length: 62 }, (_value, index) => `C${index}`), rows: [Array(62).fill("x")] });
    const result = await connector.writeListTable(contextFor(owner), request(rowsOf(3)));
    expect(result.status === "failure" && [result.error.category, result.error.ruleId]).toEqual(["timeout", "outcome_unknown"]);
    // The session was closed all the same.
    expect(operationsSoFar()).toContain("closeSession");
  });
});

describe("a column SYS-022 may not carry (NFR-INT-08, FR-040)", () => {
  it("us4_s9 is dropped and named, its header and values never reach the workbooks mock", async () => {
    const columns = [...COLUMNS, { header: "Private view", dataClass: "sensitive" }, { header: "Restricted memo", dataClass: "restricted" }];
    const rows = rowsOf(3).map((row) => [...row, "SECRET-OPINION", "SECRET-MEMO"]);
    const result = await connector.writeListTable(contextFor(owner), { ...request(rows), list: { columns, rows } });
    expect(result.status).toBe("success");
    expect(result.status === "success" && result.value.omittedColumns).toEqual(["Private view", "Restricted memo"]);

    const headersSent = mock.requestLog(runId).flatMap((entry) => entry.writtenHeaders ?? []);
    expect(headersSent).not.toContain("Private view");
    expect(headersSent).not.toContain("Restricted memo");
    expect(headersSent).toEqual(expect.arrayContaining(["Name", "Count", "Active", "Note"]));
    const read = await connector.readTable(contextFor(owner), PATH, "SRIHList", [...ALLOWED, ...columns.slice(4).map((column) => ({ header: column.header, dataClass: "general" }))]);
    expect(read.status === "success" && read.value.columns).toEqual(["Name", "Count", "Active", "Note"]);
    // The diagnostic names the columns and holds no value.
    const diagnostic = diagnostics.find((entry) => entry.operation === "writeListTable");
    expect(diagnostic?.omittedFieldNames).toEqual(["Private view", "Restricted memo"]);
    expect(JSON.stringify(diagnostics)).not.toContain("SECRET");
  });

  it("us4_s9 a list with no column that may be carried is refused, and nothing is sent", async () => {
    const logBefore = mock.requestLog(runId).length;
    const result = await connector.writeListTable(contextFor(owner), { ...request([["x"]]), list: { columns: [{ header: "Private view", dataClass: "sensitive" }], rows: [["x"]] } });
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect(mock.requestLog(runId).length).toBe(logBefore);
  });
});

describe("limits and the reach of the port (US4-s10, TS-27)", () => {
  it("fr_034 more than 10,000 rows is bad data with the rule too_large, and nothing is sent", async () => {
    const logBefore = mock.requestLog(runId).length;
    const result = await connector.writeListTable(contextFor(owner), request(rowsOf(10_001)));
    expect(result.status === "failure" && [result.error.category, result.error.ruleId]).toEqual(["bad_data", "too_large"]);
    expect(mock.requestLog(runId).length).toBe(logBefore);
  });

  it.each(["../Other.xlsx", "/Other.xlsx", "a/../b.xlsx", "Other.csv", "a\\b.xlsx"])("fr_035 the path %s is refused before any request", async (path) => {
    const logBefore = mock.requestLog(runId).length;
    const result = await connector.writeListTable(contextFor(owner), request(rowsOf(1), { path }));
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect(mock.requestLog(runId).length).toBe(logBefore);
  });

  it("fr_035 writes only into the caller's own drive: another user's drive is untouched, and a service identity is refused", async () => {
    const otherBefore = JSON.stringify(mock.drive(runId, other));
    expect((await connector.writeListTable(contextFor(owner), request(rowsOf(2)))).status).toBe("success");
    expect(JSON.stringify(mock.drive(runId, other))).toBe(otherBefore);

    const logBefore = mock.requestLog(runId).length;
    const service = await connector.writeListTable({ ...contextFor(owner), identity: { kind: "service", reference: owner } }, request(rowsOf(1)));
    expect(service.status === "failure" && service.error.category).toBe("unauthorised");
    const noToken = await connector.writeListTable(contextFor(owner, ""), request(rowsOf(1)));
    expect(noToken.status === "failure" && noToken.error.category).toBe("unauthorised");
    expect(mock.requestLog(runId).length).toBe(logBefore);
  });

  it("fr_035 the port has no delete, and the connector sends none: every request of a write is one of the contract's ten operations", async () => {
    expect([...connector.capabilities()]).toEqual(["readTable", "writeListTable", "health", "capabilities"]);
    await connector.writeListTable(contextFor(owner), request(rowsOf(2)));
    const allowed = ["getItemByPath", "createWorkbookFile", "createSession", "closeSession", "clearRange", "writeRange", "addTable", "renameTable"];
    expect(operationsSoFar().every((operation) => allowed.includes(operation))).toBe(true);
    for (const file of ["connector.ts", "graph-client.ts"]) expect(readFileSync(`connectors/excel-workbooks/${file}`, "utf8")).not.toMatch(/["']DELETE["']/);
  });
});
