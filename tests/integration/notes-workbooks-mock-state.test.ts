// F-033 T028, state parts (TS-34; FR-045, FR-046, FR-048, SIM-MCK-06, SIM-MCK-07, SIM-MCK-13, SIM-MCK-15, SIM-MCK-17,
// SIM-M365-03, SIM-M365-05, US6-s5, US6-s7, US6-s10, US6-s11, US6-s13): reset returns each mock to its seed state and
// the request log is readable; the status page shows what was received without a page title, text, name or cell value;
// seed dates re-base to the simulation's current day; a seed of another pack version stops a run; description() states
// the versions, the rules and what is left out.
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createExcelWorkbooksMock, type ExcelWorkbooksMock } from "../../mocks/excel-workbooks/server";
import { createOnenoteNotesMock, type OnenoteNotesMock } from "../../mocks/onenote-notes/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { callMockWithBytes } from "../support/graph-mock-client-bytes";
import { callMock } from "../support/outlook-mock-client";
import { readJson, type OutlookSeed, type SeedRecord } from "../support/outlook-seed-files";

const DAY = 24 * 60 * 60 * 1000;
const anchor = new Date(`${readJson<{ calendarAnchorT: string }>("data/synthetic/generated/pack.json").calendarAnchorT}T00:00:00Z`);
const notesSeed = readJson<OutlookSeed>("data/synthetic/seeds/sys-005.json");
const workbooksSeed = readJson<OutlookSeed>("data/synthetic/seeds/sys-022.json");
const note = notesSeed.records.find((record) => record.itemId === "NOTE-001") as SeedRecord;
const notesOwner = note.ownerUserId;
const master = workbooksSeed.records.find((record) => record.itemId === "WB-SE-MASTER") as SeedRecord;
const steward = master.ownerUserId;
const masterPath = String(master.mockSeedForm.workbookPath);
const BLANK = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("blank workbook bytes for the state test")]);
const NOTE_QUERY = "$select=id,title,lastModifiedDateTime&$expand=" + encodeURIComponent("parentNotebook($select=id,userRole)");

const manager = new MockRunManager(100);
let notes: OnenoteNotesMock;
let workbooks: ExcelWorkbooksMock;
const urls: Record<string, string> = {};
let certificatePem = "";
const closers: Array<() => Promise<void>> = [];

beforeAll(async () => {
  notes = createOnenoteNotesMock({ manager });
  workbooks = createExcelWorkbooksMock({ manager, blankWorkbookSha256: createHash("sha256").update(BLANK).digest("hex") });
  for (const [name, mock] of [["notes", notes], ["workbooks", workbooks]] as const) {
    const started = await mock.listen(0);
    urls[name] = `${started.url}/v1.0`;
    certificatePem = started.certificatePem;
    closers.push(started.close);
  }
});
afterAll(async () => { for (const close of closers) await close(); });

describe("reset and request log (SIM-MCK-06, SIM-MCK-15)", () => {
  it("returns the notes mock to its seed state and lets the request log be read", async () => {
    const run = notes.createRun({ simulationNow: anchor });
    const before = notes.seedSummary(run.runId);
    expect(before).toMatchObject({ packVersion: notesSeed.packVersion });
    await callMock(urls.notes, certificatePem, { path: `/me/onenote/pages/${String(note.realInterfaceForm.id)}?${NOTE_QUERY}`, token: run.tokens[notesOwner], requestId: "state-note-1" });
    const log = notes.requestLog(run.runId);
    expect(log).toEqual([expect.objectContaining({ requestId: "state-note-1", operation: "getPage", outcome: "200", origin: "hub", userId: notesOwner })]);
    expect(notes.resetRun(run.runId)).toBe(true);
    expect(notes.seedSummary(run.runId)).toEqual(before);
    expect(notes.requestLog(run.runId)).toEqual([]);
  });

  it("returns the workbooks mock to its seed state: a file the hub created is gone after reset", async () => {
    const run = workbooks.createRun({ simulationNow: anchor });
    const before = workbooks.seedSummary(run.runId);
    const created = await callMockWithBytes(urls.workbooks, certificatePem, {
      method: "PUT", path: `/me/drive/root:/${encodeURI("SRIH exports/state.xlsx")}:/content?@microsoft.graph.conflictBehavior=fail`, token: run.tokens[steward], bytes: BLANK,
    });
    expect(created.status).toBe(201);
    expect(workbooks.seedSummary(run.runId)?.fileCount).toBe((before?.fileCount ?? 0) + 1);
    expect(workbooks.requestLog(run.runId).some((entry) => entry.operation === "createWorkbookFile")).toBe(true);
    expect(workbooks.resetRun(run.runId)).toBe(true);
    expect(workbooks.seedSummary(run.runId)).toEqual(before);
    const gone = await callMock(urls.workbooks, certificatePem, { path: `/me/drive/root:/${encodeURI("SRIH exports/state.xlsx")}`, token: run.tokens[steward] });
    expect(gone.status).toBe(404);
  });

  it("keeps state between calls during one run: a written table is still there on the next read", async () => {
    const run = workbooks.createRun({ simulationNow: anchor });
    const token = run.tokens[steward];
    const id = String(((await callMockWithBytes(urls.workbooks, certificatePem, {
      method: "PUT", path: `/me/drive/root:/${encodeURI("SRIH exports/kept.xlsx")}:/content?@microsoft.graph.conflictBehavior=fail`, token, bytes: BLANK,
    })).json as { id: string }).id);
    const session = ((await callMock(urls.workbooks, certificatePem, { method: "POST", path: `/me/drive/items/${id}/workbook/createSession`, token, json: { persistChanges: true } })).json as { id: string }).id;
    const headers = { "workbook-session-id": session };
    await callMock(urls.workbooks, certificatePem, { method: "PATCH", path: `/me/drive/items/${id}/workbook/worksheets/List/range(address='A1:B2')`, token, headers, json: { values: [["A", "B"], ["x", "y"]] } });
    const table = await callMock(urls.workbooks, certificatePem, { method: "POST", path: `/me/drive/items/${id}/workbook/worksheets/List/tables/add`, token, headers, json: { address: "A1:B2", hasHeaders: true } });
    const name = (table.json as { name: string }).name;
    const rows = await callMock(urls.workbooks, certificatePem, { path: `/me/drive/items/${id}/workbook/tables/${name}/rows`, token });
    expect((rows.json as { value: Array<{ values: unknown[][] }> }).value.map((row) => row.values[0])).toEqual([["x", "y"]]);
  });
});

describe("status view (P-03)", () => {
  it("shows counts and the fault mode, never a page title or text, a name or a cell value", async () => {
    const notesRun = notes.createRun({ simulationNow: anchor });
    const workbooksRun = workbooks.createRun({ simulationNow: anchor });
    await callMock(urls.notes, certificatePem, { path: `/me/onenote/pages/${String(note.realInterfaceForm.id)}?${NOTE_QUERY}`, token: notesRun.tokens[notesOwner] });
    await callMock(urls.notes, certificatePem, { path: `/me/onenote/pages/${String(note.realInterfaceForm.id)}/content`, token: notesRun.tokens[notesOwner] });
    await callMock(urls.workbooks, certificatePem, { path: `/me/drive/root:/${encodeURI(masterPath)}`, token: workbooksRun.tokens[steward] });
    const tableName = (master.realInterfaceForm.tables as Array<{ name: string }>)[0].name;
    await callMock(urls.workbooks, certificatePem, { path: `/me/drive/items/${String(master.realInterfaceForm.id)}/workbook/tables/${tableName}/rows`, token: workbooksRun.tokens[steward] });
    const status = JSON.stringify([notes.statusView(notesRun.runId), workbooks.statusView(workbooksRun.runId)]);
    for (const record of notesSeed.records) {
      expect(status).not.toContain(String(record.mockSeedForm.title ?? "\u0000"));
      expect(status).not.toContain(String(record.mockSeedForm.notebookName ?? "\u0000"));
      expect(status).not.toContain(String(record.mockSeedForm.text ?? "\u0000").slice(0, 30) || "\u0000");
    }
    for (const row of (master.realInterfaceForm.tables as Array<{ rows: string[][] }>)[0].rows) for (const cell of row.filter((value) => value !== "")) expect(status).not.toContain(cell);
    expect(status).not.toContain(masterPath);
    expect(notes.statusView(notesRun.runId).requestCounts).toMatchObject({ "getPage:200": 1, "getPageContent:200": 1 });
    expect(workbooks.statusView(workbooksRun.runId).requestCounts).toMatchObject({ "getItemByPath:200": 1, "listTableRows:200": 1 });
  });
});

describe("seed dates re-base to the simulation's current day (SIM-MCK-13)", () => {
  it("moves a page's last-modified date by the run's start time minus the pack's anchor", async () => {
    const days = 12;
    const run = notes.createRun({ simulationNow: new Date(anchor.getTime() + days * DAY) });
    const reply = await callMock(urls.notes, certificatePem, { path: `/me/onenote/pages/${String(note.realInterfaceForm.id)}?${NOTE_QUERY}`, token: run.tokens[notesOwner] });
    const seeded = Date.parse(String(note.realInterfaceForm.lastModifiedDateTime));
    expect(Date.parse((reply.json as { lastModifiedDateTime: string }).lastModifiedDateTime)).toBe(seeded + days * DAY);
  });
});

describe("a seed of another pack version (FR-048, SIM-MCK-17)", () => {
  function seedsFolderWithVersion(seedName: "sys-005" | "sys-022", version: string): string {
    const folder = mkdtempSync(join(tmpdir(), "srih-seed-"));
    const seed = JSON.parse(readFileSync(`data/synthetic/seeds/${seedName}.json`, "utf8")) as { packVersion: string };
    writeFileSync(join(folder, `${seedName}.json`), JSON.stringify({ ...seed, packVersion: version }));
    return folder;
  }

  it("makes each mock refuse to start a run", () => {
    expect(() => createOnenoteNotesMock({ manager: new MockRunManager(), seedsFolder: seedsFolderWithVersion("sys-005", "0.0.1") }).createRun()).toThrow(/pack version/i);
    expect(() => createExcelWorkbooksMock({ manager: new MockRunManager(), seedsFolder: seedsFolderWithVersion("sys-022", "0.0.1") }).createRun()).toThrow(/pack version/i);
  });

  it("starts a run on the seed's own version", () => {
    expect(notes.seedSummary(notes.createRun({ simulationNow: anchor }).runId)?.packVersion).toBe(notesSeed.packVersion);
    expect(workbooks.seedSummary(workbooks.createRun({ simulationNow: anchor }).runId)?.packVersion).toBe(workbooksSeed.packVersion);
  });
});

describe("description() (SIM-MCK-02, SIM-M365-05)", () => {
  it("the notes mock states its versions, rules ON-01 to ON-06 and what it leaves out, change notifications included", () => {
    const description = notes.describe();
    expect(description.mockVersion).toBe("1.0.0");
    expect(description.interfaceVersion).toBe("1.0.0");
    expect(description.rules.map((rule) => rule.id)).toEqual(["ON-01", "ON-02", "ON-03", "ON-04", "ON-05", "ON-06"]);
    expect(description.selfThrottle).toMatchObject({ requests: 30, perMilliseconds: 1000, retryAfterSeconds: 1 });
    expect(description.leftOut.join(" ")).toMatch(/change notification/i);
    expect(description.leftOut.join(" ")).toMatch(/create, change, copy, move and delete/i);
  });

  it("the workbooks mock states its versions, rules XW-01 to XW-07 and what it leaves out, change notifications included", () => {
    const description = workbooks.describe();
    expect(description.mockVersion).toBe("1.0.0");
    expect(description.interfaceVersion).toBe("1.0.0");
    expect(description.rules.map((rule) => rule.id)).toEqual(["XW-01", "XW-02", "XW-03", "XW-04", "XW-05", "XW-06", "XW-07"]);
    expect(description.leftOut.join(" ")).toMatch(/change notification/i);
    expect(description.leftOut.join(" ")).toMatch(/delete, rename, move, share/i);
  });
});
