// F-033 T091 (FR-043, SIM-M365-06, US8-s11, SIM-MCK-09, IT-40, IT-115): the parity suite. The same checks run on CON-06 and CON-07 whatever
// the mode: in simulated mode against the mocks (run here); when CON06_MODE or CON07_MODE is `sandbox`, unchanged against the sandbox
// address a person gives in CON06_SANDBOX_URL / CON07_SANDBOX_URL (MODE: sandbox, run by a person; T104 lists it). In this build only
// the simulated run is made. The sandbox run is reported as skipped, never as passed.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createExcelWorkbooksConnector, type ExcelWorkbooksConnector } from "../../connectors/excel-workbooks";
import { createOnenoteNotesConnector, type OnenoteNotesConnector } from "../../connectors/onenote-notes";
import { WORKBOOKS_PORT_CAPABILITIES } from "../../connectors/excel-workbooks/port";
import { NOTES_PORT_CAPABILITIES } from "../../connectors/onenote-notes/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import { createExcelWorkbooksMock } from "../../mocks/excel-workbooks/server";
import { createOnenoteNotesMock } from "../../mocks/onenote-notes/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { readJson, type OutlookSeed, type SeedRecord } from "../support/outlook-seed-files";

const sandboxAsked = process.env.CON06_MODE === "sandbox" || process.env.CON07_MODE === "sandbox";
const notesSeed = readJson<OutlookSeed>("data/synthetic/seeds/sys-005.json");
const notesOwner = (notesSeed.records.find((record) => record.itemId === "NOTE-001") as SeedRecord).ownerUserId;
const workbooksSeed = readJson<OutlookSeed>("data/synthetic/seeds/sys-022.json");
const steward = (workbooksSeed.records.find((record) => record.itemId === "WB-SE-MASTER") as SeedRecord).ownerUserId;

const manager = new MockRunManager(100);
const closers: Array<() => Promise<void>> = [];
let notes: OnenoteNotesConnector;
let workbooks: ExcelWorkbooksConnector;
let notesContext: Parameters<OnenoteNotesConnector["listOwnNotebooks"]>[0];
let workbooksContext: Parameters<ExcelWorkbooksConnector["readTable"]>[0];

beforeAll(async () => {
  const notesMock = createOnenoteNotesMock({ manager });
  const workbooksMock = createExcelWorkbooksMock({ manager });
  const listeningNotes = await notesMock.listen(0);
  const listeningWorkbooks = await workbooksMock.listen(0);
  closers.push(listeningNotes.close, listeningWorkbooks.close);
  const options = { environment: "developer" as const, mode: "simulated", processingLocation: "Australia", caCertificatePem: listeningNotes.certificatePem };
  notes = createOnenoteNotesConnector({ ...options, simulatedUrl: `${listeningNotes.url}/v1.0` });
  workbooks = createExcelWorkbooksConnector({ ...options, simulatedUrl: `${listeningWorkbooks.url}/v1.0` });
  notesContext = { identity: { kind: "signed-in", reference: notesOwner }, userToken: notesMock.createRun().tokens[notesOwner], requestContext: createRequestContext() };
  workbooksContext = { identity: { kind: "signed-in", reference: steward }, userToken: workbooksMock.createRun().tokens[steward], requestContext: createRequestContext() };
});
afterAll(async () => { await Promise.all(closers.map((close) => close())); });

describe("parity suite, simulated mode (FR-043)", () => {
  it("CON-06 offers exactly its port's names and answers a read with hub names only", async () => {
    expect([...notes.capabilities()]).toEqual([...NOTES_PORT_CAPABILITIES]);
    const result = await notes.listOwnNotebooks(notesContext);
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    for (const notebook of result.value) expect(Object.keys(notebook).sort()).toEqual(["changedAt", "displayName", "notebookRef"]);
  });

  it("CON-06 answers a page that is not there with not_found and no content", async () => {
    const result = await notes.readPage(notesContext, "PAGE-THAT-IS-NOT-THERE");
    expect(result.status === "failure" && result.error.category).toBe("not_found");
  });

  it("CON-07 offers exactly its port's names and a written table reads back the same", async () => {
    expect([...workbooks.capabilities()]).toEqual([...WORKBOOKS_PORT_CAPABILITIES]);
    const columns = [{ header: "Name", dataClass: "general" }, { header: "Count", dataClass: "general" }];
    const written = await workbooks.writeListTable(workbooksContext, { path: "Exports/Parity.xlsx", list: { columns, rows: [["A", 1], ["B", null]] }, about: [["List", "Parity"]], replaceExisting: true });
    expect(written.status).toBe("success");
    const read = await workbooks.readTable(workbooksContext, "Exports/Parity.xlsx", "SRIHList", columns);
    expect(read.status === "success" && read.value.rows.map((row) => row.values)).toEqual([["A", 1], ["B", null]]);
  });

  it("CON-07 answers a file that is not there with not_found", async () => {
    const result = await workbooks.readTable(workbooksContext, "Nothing/Here.xlsx", "SRIHList", [{ header: "Name", dataClass: "general" }]);
    expect(result.status === "failure" && result.error.category).toBe("not_found");
  });

  it("health() is a value in both connectors, never a failure", async () => {
    expect(["available", "unavailable"]).toContain((await notes.health()).state);
    expect(["available", "unavailable"]).toContain((await workbooks.health()).state);
  });
});

// The sandbox run is a person's: it needs the UST simulation tenant. Here it is skipped, so it can never read as passed.
describe.skip(`parity suite, sandbox mode (MODE: sandbox, run by a person; T104)${sandboxAsked ? " — asked for, but not run in this build" : ""}`, () => {
  it("runs the same checks against CON06_SANDBOX_URL and CON07_SANDBOX_URL", () => {
    expect(sandboxAsked).toBe(true);
  });
});
