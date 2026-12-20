// F-033 T027 (TS-34 routes and rules, TS-23 own-drive part; FR-044, FR-045, SIM-MCK-04, SIM-MCK-05, SIM-MCK-16,
// SIM-M365-01, SIM-M365-02, SIM-M365-04, US6-s2, US6-s3, US6-s8, US6-s12, SC-006): the workbooks mock answers the ten
// routes of excel-graph.openapi.yaml as the contract says, applies rules XW-01 to XW-07, and gives each of the five
// fault modes its stated reply.
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { createExcelWorkbooksMock, type ExcelWorkbooksMock } from "../../mocks/excel-workbooks/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { callMockWithBytes } from "../support/graph-mock-client-bytes";
import { untilTimerSet } from "../support/graph-mock-timers";
import { callMock } from "../support/outlook-mock-client";
import { readJson, type OutlookSeed, type SeedRecord } from "../support/outlook-seed-files";

const contract = loadOpenApiContract("specs/033-migration-import-and-knowledge/contracts/excel-graph.openapi.yaml");
const anchor = new Date(`${readJson<{ calendarAnchorT: string }>("data/synthetic/generated/pack.json").calendarAnchorT}T00:00:00Z`);
const seed = readJson<OutlookSeed>("data/synthetic/seeds/sys-022.json");
const workbooks = seed.records.filter((record) => !record.itemId.startsWith("FAULT-"));
const master = workbooks.find((record) => record.itemId === "WB-SE-MASTER") as SeedRecord;
const steward = master.ownerUserId;
const masterTable = (master.realInterfaceForm.tables as Array<{ name: string; columns: string[]; rows: unknown[][] }>)[0];
const masterPath = String(master.mockSeedForm.workbookPath);
const masterId = String(master.realInterfaceForm.id);
const plant = workbooks.find((record) => record.plant?.kind === "access-plant") as SeedRecord;
const plantTable = (plant.realInterfaceForm.tables as Array<{ name: string }>)[0];
const hiddenFrom = plant.plant?.hiddenFromUserId as string;

// The blank workbook the hub's export code will send (T073). Until it exists the mock is told the bytes' hash.
const BLANK = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("blank workbook bytes for the mock test")]);
const BLANK_SHA256 = createHash("sha256").update(BLANK).digest("hex");

const manager = new MockRunManager(100);
let mock: ExcelWorkbooksMock;
let baseUrl: string;
let certificatePem: string;
let close: () => Promise<void>;
let tokens: Record<string, string>;
let runId: string;

beforeAll(async () => {
  mock = createExcelWorkbooksMock({ manager, blankWorkbookSha256: BLANK_SHA256, slowDelayMilliseconds: 10_000, retryAfterSeconds: 7 });
  const listening = await mock.listen(0);
  ({ certificatePem, close } = listening);
  baseUrl = `${listening.url}/v1.0`;
  ({ tokens, runId } = mock.createRun({ simulationNow: anchor }));
});
afterAll(async () => { await close(); });

const pathOf = (workbookPath: string) => `/me/drive/root:/${encodeURI(workbookPath)}`;
const get = (path: string, token: string | undefined, tokenKind?: string | null) => callMock(baseUrl, certificatePem, { path, token, tokenKind });
const post = (path: string, token: string, json: unknown, headers?: Record<string, string>, method = "POST") => callMock(baseUrl, certificatePem, { method, path, token, json, headers });
const items = (id: string) => `/me/drive/items/${id}/workbook`;
const rowsPath = (id: string, table: string, query = "") => `${items(id)}/tables/${table}/rows${query}`;
const range = (id: string, sheet: string, address: string) => `${items(id)}/worksheets/${sheet}/range(address='${address}')`;

describe("reads answer with the contract's shapes", () => {
  it("getItemByPath gives the drive item of the caller's own file", async () => {
    const reply = await get(pathOf(masterPath), tokens[steward]);
    expect(reply.status).toBe(200);
    expect(contract.validate("DriveItem", reply.json)).toEqual([]);
    expect(reply.json).toMatchObject({ id: masterId, name: master.realInterfaceForm.name });
  });

  it("listTableColumns gives the columns in order", async () => {
    const reply = await get(`${items(masterId)}/tables/${masterTable.name}/columns?$select=name`, tokens[steward]);
    expect(reply.status).toBe(200);
    expect((reply.json as { value: Array<{ name: string }> }).value.map((column) => column.name)).toEqual(masterTable.columns);
  });

  it("listTableRows gives the rows by $top and @odata.nextLink, each row with its index and one row of values", async () => {
    const first = await get(rowsPath(masterId, masterTable.name, "?$top=2"), tokens[steward]);
    expect(first.status).toBe(200);
    expect(contract.validate("RowCollection", first.json)).toEqual([]);
    const body = first.json as { value: Array<{ index: number; values: unknown[][] }>; "@odata.nextLink"?: string };
    expect(body.value.map((row) => row.index)).toEqual([0, 1]);
    expect(body.value[0].values).toEqual([masterTable.rows[0]]);
    expect(body["@odata.nextLink"]).toBeDefined();
    // Follow the links to the end: the page size travels with them.
    const read = [...body.value];
    let link = body["@odata.nextLink"];
    while (link) {
      const next = new URL(link);
      const page = (await get(`${next.pathname.replace("/v1.0", "")}${next.search}`, tokens[steward])).json as typeof body;
      read.push(...page.value);
      link = page["@odata.nextLink"];
    }
    expect(read.map((row) => row.index)).toEqual(masterTable.rows.map((_row, index) => index));
    expect(read.map((row) => row.values[0])).toEqual(masterTable.rows);
  });

  it("refuses an invalid path, a missing $select and a $top above 500 with 400", async () => {
    expect((await get("/me/drive/root:/..%2Fother.xlsx", tokens[steward])).status).toBe(400);
    expect((await get("/me/drive/root:/notes.txt", tokens[steward])).status).toBe(400);
    expect((await get(`${items(masterId)}/tables/${masterTable.name}/columns`, tokens[steward])).status).toBe(400);
    expect((await get(rowsPath(masterId, masterTable.name, "?$top=501"), tokens[steward])).status).toBe(400);
  });
});

describe("XW-01, XW-02 and XW-03: a user reaches only their own drive", () => {
  it("answers 404 with the missing-path body to another user's path, item id and table, and shows them no cell", async () => {
    const stranger = Object.keys(tokens).find((user) => user !== steward) as string;
    const missing = await get(pathOf("No such folder/missing.xlsx"), tokens[stranger]);
    const theirs = await get(pathOf(masterPath), tokens[stranger]);
    expect(theirs.status).toBe(404);
    expect(theirs.text).toBe(missing.text);
    expect(contract.validate("GraphError", theirs.json)).toEqual([]);
    for (const path of [rowsPath(masterId, masterTable.name), `${items(masterId)}/tables/${masterTable.name}/columns?$select=name`]) {
      const reply = await get(path, tokens[stranger]);
      expect(reply.status, path).toBe(404);
      expect(reply.text, path).not.toContain(String(masterTable.rows[0][1]));
    }
  });

  it("gives the access plant to its owner only", async () => {
    const own = await get(rowsPath(String(plant.realInterfaceForm.id), plantTable.name), tokens[plant.ownerUserId]);
    expect(own.status).toBe(200);
    const theirs = await get(rowsPath(String(plant.realInterfaceForm.id), plantTable.name), tokens[hiddenFrom]);
    expect(theirs.status).toBe(404);
    expect((await get(pathOf(String(plant.mockSeedForm.workbookPath)), tokens[hiddenFrom])).status).toBe(404);
  });

  it("serves no other drive and no user path", async () => {
    for (const path of [`/users/${steward}/drive/root:/x.xlsx`, `/drives/D1/items/${masterId}/workbook/tables/${masterTable.name}/rows`, "/me/drives", "/sites/S1/drive"]) {
      expect((await get(path, tokens[steward])).status, path).toBe(404);
    }
  });

  it("answers 401 to no token, an unknown token and a real-identity-shaped token; 403 to another token kind", async () => {
    const realShaped = "eyJ0eXAiOiJKV1QiLCJhbGciOiJSUzI1NiJ9.eyJpc3MiOiJodHRwczovL3N0cy5leGFtcGxlLmludmFsaWQvIn0.c2ln";
    for (const token of [undefined, "not-a-token", realShaped]) {
      const reply = await get(pathOf(masterPath), token);
      expect(reply.status).toBe(401);
      expect(contract.validate("GraphError", reply.json)).toEqual([]);
    }
    expect((await get(pathOf(masterPath), tokens[steward], "application")).status).toBe(403);
    expect((await get(pathOf(masterPath), tokens[steward], null)).status).toBe(403);
  });
});

describe("writes: create, session, write, add table, rename, read back (XW-04, XW-07)", () => {
  const newPath = "SRIH exports/new-list.xlsx";
  const header = ["Name", "Organisation", "Work email"];
  const dataRows = [["Zhen Takada", "City and Environment Directorate", "zhen.takada@gov-sim.example"], ["Adele Lyndon", "Chief Minister, Treasury and Economic Development Directorate", "adele.lyndon@gov-sim.example"]];
  const put = (path: string, token: string, bytes: Buffer) => callMockWithBytes(baseUrl, certificatePem, { method: "PUT", path: `${pathOf(path)}:/content?@microsoft.graph.conflictBehavior=fail`, token, bytes });

  it("creates the file from the blank bytes only, and refuses an existing path with 409 nameAlreadyExists", async () => {
    const run = mock.createRun({ simulationNow: anchor });
    const created = await put(newPath, run.tokens[steward], BLANK);
    expect(created.status).toBe(201);
    expect(contract.validate("DriveItem", created.json)).toEqual([]);
    expect(created.json).toMatchObject({ name: "new-list.xlsx" });
    const again = await put(newPath, run.tokens[steward], BLANK);
    expect(again.status).toBe(409);
    expect((again.json as { error: { code: string } }).error.code).toBe("nameAlreadyExists");
    const other = await put("SRIH exports/other.xlsx", run.tokens[steward], Buffer.from("not a workbook"));
    expect(other.status).toBe(400);
    expect((await get(pathOf("SRIH exports/other.xlsx"), run.tokens[steward])).status).toBe(404);
    const tooBig = await put("SRIH exports/big.xlsx", run.tokens[steward], Buffer.concat([BLANK, Buffer.alloc(65_537)]));
    expect(tooBig.status).toBe(400);
  });

  it("writes a table in a session and reads back the same rows and values", async () => {
    const run = mock.createRun({ simulationNow: anchor });
    const token = run.tokens[steward];
    const id = String(((await put(newPath, token, BLANK)).json as { id: string }).id);
    const session = await post(`${items(id)}/createSession`, token, { persistChanges: true });
    expect(session.status).toBe(201);
    const sessionId = (session.json as { id: string }).id;
    const withSession = { "workbook-session-id": sessionId };
    const written = await post(range(id, "List", "A1:C3"), token, { values: [header, ...dataRows] }, withSession, "PATCH");
    expect(written.status).toBe(200);
    const table = await post(`${items(id)}/worksheets/List/tables/add`, token, { address: "A1:C3", hasHeaders: true }, withSession);
    expect(table.status).toBe(201);
    expect(table.json).toMatchObject({ id: expect.any(String), name: expect.any(String) });
    const tableName = (table.json as { name: string }).name;
    expect((await post(`${items(id)}/tables/${tableName}`, token, { name: "SRIHList" }, withSession, "PATCH")).status).toBe(200);
    expect((await post(`${items(id)}/closeSession`, token, undefined, withSession)).status).toBe(204);

    const columns = await get(`${items(id)}/tables/SRIHList/columns?$select=name`, token);
    expect((columns.json as { value: Array<{ name: string }> }).value.map((column) => column.name)).toEqual(header);
    const rows = await get(rowsPath(id, "SRIHList"), token);
    expect((rows.json as { value: Array<{ values: unknown[][] }> }).value.map((row) => row.values[0])).toEqual(dataRows);
    expect((await get(pathOf(newPath), token)).json).toMatchObject({ id });
  });

  it("clears the range and writes again: the table reads back the new, smaller content", async () => {
    const run = mock.createRun({ simulationNow: anchor });
    const token = run.tokens[steward];
    const id = String(((await put(newPath, token, BLANK)).json as { id: string }).id);
    const sessionId = ((await post(`${items(id)}/createSession`, token, { persistChanges: true })).json as { id: string }).id;
    const withSession = { "workbook-session-id": sessionId };
    await post(range(id, "List", "A1:C3"), token, { values: [header, ...dataRows] }, withSession, "PATCH");
    const tableName = ((await post(`${items(id)}/worksheets/List/tables/add`, token, { address: "A1:C3", hasHeaders: true }, withSession)).json as { name: string }).name;
    await post(`${items(id)}/tables/${tableName}`, token, { name: "SRIHList" }, withSession, "PATCH");
    expect((await post(`${range(id, "List", "A1:C3")}/clear`, token, { applyTo: "All" }, withSession)).status).toBe(204);
    await post(range(id, "List", "A1:C2"), token, { values: [header, dataRows[0]] }, withSession, "PATCH");
    const second = ((await post(`${items(id)}/worksheets/List/tables/add`, token, { address: "A1:C2", hasHeaders: true }, withSession)).json as { name: string }).name;
    expect((await post(`${items(id)}/tables/${second}`, token, { name: "SRIHList" }, withSession, "PATCH")).status).toBe(200);
    const rows = await get(rowsPath(id, "SRIHList"), token);
    expect((rows.json as { value: Array<{ values: unknown[][] }> }).value.map((row) => row.values[0])).toEqual([dataRows[0]]);
  });

  it("XW-07: a write with no session, a closed session or another file's session is refused 400 and changes nothing", async () => {
    const run = mock.createRun({ simulationNow: anchor });
    const token = run.tokens[steward];
    const id = String(((await put(newPath, token, BLANK)).json as { id: string }).id);
    const sessionId = ((await post(`${items(id)}/createSession`, token, { persistChanges: true })).json as { id: string }).id;
    const noSession = await callMock(baseUrl, certificatePem, { method: "PATCH", path: range(id, "List", "A1:C1"), token, json: { values: [header] } });
    expect(noSession.status).toBe(400);
    const wrongItem = await post(range(masterId, "List", "A1:C1"), token, { values: [header] }, { "workbook-session-id": sessionId }, "PATCH");
    expect(wrongItem.status).toBe(400);
    await post(`${items(id)}/closeSession`, token, undefined, { "workbook-session-id": sessionId });
    const closed = await post(range(id, "List", "A1:C1"), token, { values: [header] }, { "workbook-session-id": sessionId }, "PATCH");
    expect(closed.status).toBe(400);
    const held = mock.drive(run.runId, steward).find((file) => file.id === id);
    expect(held).toMatchObject({ tableCount: 0, cellCount: 0 });
  });

  it("another user cannot open a session, write or see the created file", async () => {
    const run = mock.createRun({ simulationNow: anchor });
    const id = String(((await put(newPath, run.tokens[steward], BLANK)).json as { id: string }).id);
    const stranger = Object.keys(run.tokens).find((user) => user !== steward) as string;
    expect((await post(`${items(id)}/createSession`, run.tokens[stranger], { persistChanges: true })).status).toBe(404);
    expect((await get(pathOf(newPath), run.tokens[stranger])).status).toBe(404);
  });

  it("refuses a body the contract does not allow: persistChanges false, an address that is not a range, a sheet other than List or About", async () => {
    const run = mock.createRun({ simulationNow: anchor });
    const token = run.tokens[steward];
    const id = String(((await put(newPath, token, BLANK)).json as { id: string }).id);
    expect((await post(`${items(id)}/createSession`, token, { persistChanges: false })).status).toBe(400);
    const sessionId = ((await post(`${items(id)}/createSession`, token, { persistChanges: true })).json as { id: string }).id;
    const withSession = { "workbook-session-id": sessionId };
    expect((await post(range(id, "List", "A1:C1"), token, { values: [header], extra: 1 }, withSession, "PATCH")).status).toBe(400);
    expect((await post(range(id, "List", "ZZZZ1"), token, { values: [header] }, withSession, "PATCH")).status).toBe(400);
    expect((await post(range(id, "Other", "A1:C1"), token, { values: [header] }, withSession, "PATCH")).status).toBe(400);
    await post(range(id, "List", "A1:C1"), token, { values: [header] }, withSession, "PATCH");
    const made = (await post(`${items(id)}/worksheets/List/tables/add`, token, { address: "A1:C1", hasHeaders: true }, withSession)).json as { name: string };
    expect((await post(`${items(id)}/tables/${made.name}`, token, { name: "NotAllowed" }, withSession, "PATCH")).status).toBe(400);
    expect((await post(`${items(id)}/tables/NoSuchTable`, token, { name: "SRIHList" }, withSession, "PATCH")).status).toBe(404);
  });

  it("XW-05: the request log holds the header row of a write and never a data value", async () => {
    const run = mock.createRun({ simulationNow: anchor });
    const token = run.tokens[steward];
    const id = String(((await put(newPath, token, BLANK)).json as { id: string }).id);
    const sessionId = ((await post(`${items(id)}/createSession`, token, { persistChanges: true })).json as { id: string }).id;
    await post(range(id, "List", "A1:C3"), token, { values: [header, ...dataRows] }, { "workbook-session-id": sessionId }, "PATCH");
    const write = mock.requestLog(run.runId).find((entry) => entry.operation === "writeRange");
    expect(write?.writtenHeaders).toEqual(header);
    const everything = JSON.stringify([mock.requestLog(run.runId), mock.statusView(run.runId)]);
    for (const row of dataRows) for (const value of row) expect(everything).not.toContain(value);
  });
});

describe("XW-06 self-throttle", () => {
  it("answers 429 with Retry-After 1 to the 31st request of one user within 1,000 ms", async () => {
    const run = mock.createRun({ simulationNow: anchor });
    const fast = await Promise.all(Array.from({ length: 31 }, () => get(pathOf(masterPath), run.tokens[steward])));
    const throttled = fast.filter((reply) => reply.status === 429);
    expect(throttled.length).toBeGreaterThanOrEqual(1);
    expect(throttled[0].headers["retry-after"]).toBe("1");
  });
});

describe("the five fault modes (SIM-MCK-05)", () => {
  const withFault = (mode: Parameters<MockRunManager["setFault"]>[1]) => {
    const run = mock.createRun({ simulationNow: anchor });
    manager.setFault(run.runId, mode);
    return run;
  };
  const rows = rowsPath(masterId, masterTable.name);

  it("down: answers 503 with the Graph error body", async () => {
    const reply = await get(rows, withFault("down").tokens[steward]);
    expect(reply.status).toBe(503);
    expect(contract.validate("GraphError", reply.json)).toEqual([]);
  });

  it("throttled: answers 429 with the Retry-After the mock was given", async () => {
    const reply = await get(rows, withFault("throttled").tokens[steward]);
    expect(reply.status).toBe(429);
    expect(reply.headers["retry-after"]).toBe("7");
  });

  it("slow: the normal reply comes after a 10,000 ms delay", async () => {
    const run = withFault("slow");
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      let answered = false;
      const before = vi.getTimerCount();
      const pending = get(rows, run.tokens[steward]).then((reply) => { answered = true; return reply; });
      await untilTimerSet(before);
      await vi.advanceTimersByTimeAsync(9_900);
      await new Promise((resolve) => setImmediate(resolve));
      expect(answered).toBe(false);
      await vi.advanceTimersByTimeAsync(200);
      const reply = await pending;
      expect(reply.status).toBe(200);
      expect(contract.validate("RowCollection", reply.json)).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("bad data: the malformed fixture comes in place of the rows, and it is not JSON", async () => {
    const reply = await get(rows, withFault("bad_data").tokens[steward]);
    expect(reply.status).toBe(200);
    expect(reply.json).toBeUndefined();
    expect(reply.text).toBe(String((seed.records.find((record) => record.itemId === "FAULT-SYS-022-MALFORMED") as SeedRecord).mockSeedForm.payload));
  });

  it("duplicate: the first row is returned twice with the same index", async () => {
    const reply = await get(rows, withFault("duplicate").tokens[steward]);
    const value = (reply.json as { value: Array<{ index: number }> }).value;
    expect(value).toHaveLength(masterTable.rows.length + 1);
    expect(value.filter((row) => row.index === 0)).toHaveLength(2);
  });
});
