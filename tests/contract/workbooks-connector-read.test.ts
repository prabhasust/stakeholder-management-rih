// F-033 T034 (TS-27 read part, TS-06 connector part; FR-002, FR-034, FR-035, FR-038, SIM-CON-06, NFR-SEC-A07, NFR-INT-08,
// US1-s2, US8-s12): CON-07's read path against the workbooks mock. `capabilities()` is exactly four names; each mapped
// Graph field maps to its hub field in the one mapping file and an unmapped one is dropped; only hub types come back; a
// column not allowed, or of a class SYS-022 does not carry, is never read; a missing file or table is `not_found`; a table
// of more than 2,000 rows or 60 columns is `bad_data` `too_large`; no token is `unauthorised` with no request sent.
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:https";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createExcelWorkbooksConnector, type ExcelWorkbooksConnector } from "../../connectors/excel-workbooks";
import { toWorkbookRow } from "../../connectors/excel-workbooks/mapping";
import { WORKBOOKS_PORT_CAPABILITIES, type AllowedColumn, type CallContext } from "../../connectors/excel-workbooks/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import { createExcelWorkbooksMock, type ExcelWorkbooksMock } from "../../mocks/excel-workbooks/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { createLocalCertificate } from "../../scripts/create-local-certificate";
import { callMockWithBytes } from "../support/graph-mock-client-bytes";
import { callMock } from "../support/outlook-mock-client";
import { readJson, type OutlookSeed, type SeedRecord } from "../support/outlook-seed-files";

const seed = readJson<OutlookSeed>("data/synthetic/seeds/sys-022.json");
const master = seed.records.find((record) => record.itemId === "WB-SE-MASTER") as SeedRecord;
const steward = master.ownerUserId;
const masterPath = String(master.mockSeedForm.workbookPath);
const masterTable = (master.realInterfaceForm.tables as Array<{ name: string; columns: string[]; rows: unknown[][] }>)[0];
const BLANK = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("blank workbook for the connector test")]);

/** The columns of the master table with the classes the seed gives them; the mapped ones only (se-contacts template). */
const seedClasses = new Map((master.mockSeedForm.tables as Array<{ columns: Array<{ header: string; dataClass: string }> }>)[0].columns.map((column) => [column.header, column.dataClass]));
const MAPPED = ["Row", "First name", "Surname", "Organisation", "Position", "Work email", "Work phone"];
const mappedColumns: AllowedColumn[] = MAPPED.map((header) => ({ header, dataClass: seedClasses.get(header) as string }));

const manager = new MockRunManager(100);
let mock: ExcelWorkbooksMock;
let connector: ExcelWorkbooksConnector;
let baseUrl: string;
let certificatePem: string;
let tokens: Record<string, string>;
let runId: string;
let close: () => Promise<void>;

const contextFor = (userId: string, token: string | undefined = tokens[userId]): CallContext => ({
  identity: { kind: "signed-in", reference: userId }, userToken: token ?? "", requestContext: createRequestContext(),
});

beforeAll(async () => {
  mock = createExcelWorkbooksMock({ manager });
  const listening = await mock.listen(0);
  ({ certificatePem, close } = listening);
  baseUrl = `${listening.url}/v1.0`;
  ({ tokens, runId } = mock.createRun());
  connector = createExcelWorkbooksConnector({ environment: "developer", mode: "simulated", simulatedUrl: baseUrl, processingLocation: "Australia", caCertificatePem: certificatePem });
});
afterAll(async () => { await close(); });

describe("capabilities and the one mapping", () => {
  it("capabilities() is exactly readTable, writeListTable, health and capabilities", () => {
    expect([...WORKBOOKS_PORT_CAPABILITIES]).toEqual(["readTable", "writeListTable", "health", "capabilities"]);
    expect([...connector.capabilities()]).toEqual(["readTable", "writeListTable", "health", "capabilities"]);
  });

  it("maps each Graph row field to its hub field and drops an unmapped Graph field", () => {
    const graphRow = { index: 3, values: [["a", 2, true, null]], "@odata.etag": "W/\"x\"", vendorOnly: "dropped" };
    expect(toWorkbookRow(graphRow)).toEqual({ rowIndex: 3, values: ["a", 2, true, null] });
    expect(Object.keys(toWorkbookRow(graphRow)).sort()).toEqual(["rowIndex", "values"]);
  });
});

describe("readTable", () => {
  it("gives the rows of the S&E master table, only the allowed columns, in table order, with the omitted columns named", async () => {
    const result = await connector.readTable(contextFor(steward), masterPath, masterTable.name, mappedColumns);
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.table).toBe(masterTable.name);
    expect(result.value.columns).toEqual(MAPPED);
    expect(result.value.omittedColumns).toEqual(["Comments", "Status colour"]);
    const keep = MAPPED.map((header) => masterTable.columns.indexOf(header));
    // An empty cell is `null` at the port (T072; port contract "null for empty"), so a seeded "" reads as null.
    expect(result.value.rows).toEqual(masterTable.rows.map((row, index) => ({ rowIndex: index, values: keep.map((column) => (row[column] === "" ? null : row[column])) })));
    // A column that is not allowed never leaves the connector: its values are in no part of the result.
    expect(JSON.stringify(result)).not.toContain("Prefers email.");
    expect(JSON.stringify(result)).not.toContain("amber");
  });

  it("us1_s2 does not read a column of a class SYS-022 does not carry, even when the caller lists it", async () => {
    const asked: AllowedColumn[] = [{ header: "Row", dataClass: "general" }, { header: "Work email", dataClass: "restricted" }, { header: "Surname", dataClass: "sensitive" }];
    const result = await connector.readTable(contextFor(steward), masterPath, masterTable.name, asked);
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.columns).toEqual(["Row"]);
    expect(result.value.omittedColumns).toEqual(expect.arrayContaining(["Work email", "Surname"]));
    expect(JSON.stringify(result)).not.toContain("gov-sim.example");
    expect(JSON.stringify(result)).not.toContain("Takada");
  });

  it("answers not_found for a missing file, a missing table and another user's file, the same for each", async () => {
    const stranger = Object.keys(tokens).find((user) => user !== steward) as string;
    const results = await Promise.all([
      connector.readTable(contextFor(steward), "SE contacts/no-such-file.xlsx", masterTable.name, mappedColumns),
      connector.readTable(contextFor(steward), masterPath, "NoSuchTable", mappedColumns),
      connector.readTable(contextFor(stranger), masterPath, masterTable.name, mappedColumns),
    ]);
    for (const result of results) expect(result.status === "failure" && result.error.category).toBe("not_found");
    // Another user's file cannot be told from a missing one: the same error, field for field.
    const errors = results.map((result) => (result.status === "failure" ? result.error : undefined));
    expect(errors[2]).toEqual(errors[0]);
  });

  it("refuses an input that does not fit the port with bad_data naming the field, and sends nothing", async () => {
    const before = mock.requestLog(runId).length;
    const call = (path: string, table: string, columns: AllowedColumn[]) => connector.readTable(contextFor(steward), path, table, columns);
    const fieldOf = (result: Awaited<ReturnType<typeof call>>) => (result.status === "failure" ? [result.error.category, result.error.fieldName] : ["success"]);
    expect(fieldOf(await call("../other.xlsx", masterTable.name, mappedColumns))).toEqual(["bad_data", "path"]);
    expect(fieldOf(await call("/absolute.xlsx", masterTable.name, mappedColumns))).toEqual(["bad_data", "path"]);
    expect(fieldOf(await call("notes.txt", masterTable.name, mappedColumns))).toEqual(["bad_data", "path"]);
    expect(fieldOf(await call(masterPath, "bad name", mappedColumns))).toEqual(["bad_data", "table"]);
    expect(fieldOf(await call(masterPath, masterTable.name, []))).toEqual(["bad_data", "allowedColumns"]);
    expect(mock.requestLog(runId)).toHaveLength(before);
  });
});

describe("no token and no service identity (FR-035, NFR-SEC-A07)", () => {
  it("answers unauthorised to an empty token, a service identity and an over-long token, and the mock log is unchanged", async () => {
    const before = mock.requestLog(runId).length;
    const service: CallContext = { identity: { kind: "service", reference: "BFF-SERVICE-IDENTITY" }, userToken: tokens[steward], requestContext: createRequestContext() };
    const results = await Promise.all([
      connector.readTable(contextFor(steward, ""), masterPath, masterTable.name, mappedColumns),
      connector.readTable(service, masterPath, masterTable.name, mappedColumns),
      connector.readTable(contextFor(steward, "x".repeat(8_193)), masterPath, masterTable.name, mappedColumns),
    ]);
    for (const result of results) expect(result.status === "failure" && result.error.category).toBe("unauthorised");
    expect(mock.requestLog(runId)).toHaveLength(before);
  });

  it("answers unauthorised when the mock refuses the token, and a simulated call carries the delegated token kind", async () => {
    const refused = await connector.readTable(contextFor(steward, "not-a-run-token"), masterPath, masterTable.name, mappedColumns);
    expect(refused.status === "failure" && refused.error.category).toBe("unauthorised");
    // The mock answers 403 to any token kind but `delegated`, so a successful read shows the header was sent.
    expect((await connector.readTable(contextFor(steward), masterPath, masterTable.name, mappedColumns)).status).toBe("success");
    expect(mock.requestLog(runId).some((entry) => entry.operation === "listTableRows" && entry.userId === steward && entry.outcome === "200")).toBe(true);
  });
});

describe("limits: 2,000 rows and 60 columns (FR-034)", () => {
  async function writeTable(token: string, path: string, rows: number): Promise<string> {
    const created = await callMockWithBytes(baseUrl, certificatePem, { method: "PUT", path: `/me/drive/root:/${encodeURI(path)}:/content?@microsoft.graph.conflictBehavior=fail`, token, bytes: BLANK });
    const id = (created.json as { id: string }).id;
    const session = ((await callMock(baseUrl, certificatePem, { method: "POST", path: `/me/drive/items/${id}/workbook/createSession`, token, json: { persistChanges: true } })).json as { id: string }).id;
    const headers = { "workbook-session-id": session };
    const values = [["Key", "Value"], ...Array.from({ length: rows }, (_row, index) => [`K${index + 1}`, index + 1])];
    await callMock(baseUrl, certificatePem, { method: "PATCH", path: `/me/drive/items/${id}/workbook/worksheets/List/range(address='A1:B${rows + 1}')`, token, headers, json: { values } });
    const table = ((await callMock(baseUrl, certificatePem, { method: "POST", path: `/me/drive/items/${id}/workbook/worksheets/List/tables/add`, token, headers, json: { address: `A1:B${rows + 1}`, hasHeaders: true } })).json as { name: string }).name;
    await callMock(baseUrl, certificatePem, { method: "PATCH", path: `/me/drive/items/${id}/workbook/tables/${table}`, token, headers, json: { name: "SRIHList" } });
    return id;
  }
  const keyAndValue: AllowedColumn[] = [{ header: "Key", dataClass: "general" }, { header: "Value", dataClass: "general" }];

  it("reads a table of exactly 2,000 rows, across four requests of 500, with every row index once", async () => {
    const run = mock.createRun();
    await writeTable(run.tokens[steward], "Limits/two-thousand.xlsx", 2000);
    const reading = createExcelWorkbooksConnector({ environment: "developer", mode: "simulated", simulatedUrl: baseUrl, processingLocation: "Australia", caCertificatePem: certificatePem });
    const result = await reading.readTable(contextFor(steward, run.tokens[steward]), "Limits/two-thousand.xlsx", "SRIHList", keyAndValue);
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.rows).toHaveLength(2000);
    expect(result.value.rows[1999]).toEqual({ rowIndex: 1999, values: ["K2000", 2000] });
    expect(mock.requestLog(run.runId).filter((entry) => entry.operation === "listTableRows").length).toBeLessThanOrEqual(5);
  });

  it("refuses a table of 2,001 rows as bad_data too_large, with no row returned", async () => {
    const run = mock.createRun();
    await writeTable(run.tokens[steward], "Limits/too-many.xlsx", 2001);
    const result = await connector.readTable(contextFor(steward, run.tokens[steward]), "Limits/too-many.xlsx", "SRIHList", keyAndValue);
    expect(result.status === "failure" && [result.error.category, result.error.ruleId]).toEqual(["bad_data", "too_large"]);
    expect("value" in result).toBe(false);
  });

  /** A stand-in for Graph that answers the three read routes with a table of 61 columns (the mock cannot write one). */
  describe("a table of 61 columns", () => {
    let stub: Server;
    let stubUrl: string;
    beforeAll(async () => {
      const files = createLocalCertificate();
      stub = createServer({ key: readFileSync(files.keyPath), cert: readFileSync(files.certificatePath) }, (request, response) => {
        const path = new URL(request.url ?? "/", "https://127.0.0.1").pathname;
        response.setHeader("Content-Type", "application/json");
        if (path.includes("/columns")) response.end(JSON.stringify({ value: Array.from({ length: 61 }, (_c, index) => ({ name: `C${index}` })) }));
        else if (path.includes("/rows")) response.end(JSON.stringify({ value: [{ index: 0, values: [Array.from({ length: 61 }, () => "x")] }] }));
        else response.end(JSON.stringify({ id: "ITEM-1", name: "wide.xlsx" }));
      });
      await new Promise<void>((resolve) => stub.listen(0, "127.0.0.1", resolve));
      stubUrl = `https://127.0.0.1:${(stub.address() as AddressInfo).port}/v1.0`;
    });
    afterAll(async () => { await new Promise<void>((resolve) => stub.close(() => resolve())); });

    it("is bad_data too_large", async () => {
      const wide = createExcelWorkbooksConnector({ environment: "developer", mode: "simulated", simulatedUrl: stubUrl, processingLocation: "Australia", caCertificatePem: readFileSync(createLocalCertificate().certificatePath, "utf8") });
      const result = await wide.readTable(contextFor(steward), "wide.xlsx", "Wide", [{ header: "C0", dataClass: "general" }]);
      expect(result.status === "failure" && [result.error.category, result.error.ruleId]).toEqual(["bad_data", "too_large"]);
    });
  });
});

describe("fault modes that change a read (SIM-MCK-05)", () => {
  it("duplicate: a row index returned twice is passed on once", async () => {
    const run = mock.createRun();
    manager.setFault(run.runId, "duplicate");
    const result = await connector.readTable(contextFor(steward, run.tokens[steward]), masterPath, masterTable.name, mappedColumns);
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    expect(result.value.rows.map((row) => row.rowIndex)).toEqual(masterTable.rows.map((_row, index) => index));
  });

  it("bad data: a reply that is not the contract's is bad_data, with nothing passed on", async () => {
    const run = mock.createRun();
    manager.setFault(run.runId, "bad_data");
    const result = await connector.readTable(contextFor(steward, run.tokens[steward]), masterPath, masterTable.name, mappedColumns);
    expect(result.status === "failure" && result.error.category).toBe("bad_data");
    expect("value" in result).toBe(false);
  });
});

// The writeListTable stub (A-T2) was replaced in T072; tests/contract/workbooks-connector-write.test.ts covers it.
describe("health (T093 replaced the stub of A-T1)", () => {
  it("is available when the mock answers a TLS connect, and unavailable when nothing listens", async () => {
    expect(await connector.health()).toEqual({ state: "available", breaker: "closed" });
    const nothing = createExcelWorkbooksConnector({ environment: "developer", mode: "simulated", simulatedUrl: "https://127.0.0.1:1/v1.0", processingLocation: "Australia", caCertificatePem: certificatePem });
    expect((await nothing.health()).state).toBe("unavailable");
  });
});

describe("the factory refuses what it must (FR-038, NFR-INT-03)", () => {
  const options = { environment: "developer" as const, mode: "simulated", simulatedUrl: "https://127.0.0.1:3450/v1.0", processingLocation: "Australia" };
  it("refuses live mode, an http address and a processing location that is not Australia", () => {
    expect(() => createExcelWorkbooksConnector({ ...options, mode: "live" })).toThrow(/live/i);
    expect(() => createExcelWorkbooksConnector({ ...options, simulatedUrl: "http://127.0.0.1:3450/v1.0" })).toThrow(/https/i);
    expect(() => createExcelWorkbooksConnector({ ...options, processingLocation: undefined })).toThrow(/Australia/);
    expect(() => createExcelWorkbooksConnector({ ...options, processingLocation: "Singapore" })).toThrow(/Australia/);
  });

  it("builds in simulated mode", () => {
    expect(createExcelWorkbooksConnector(options).capabilities()).toHaveLength(4);
  });
});
