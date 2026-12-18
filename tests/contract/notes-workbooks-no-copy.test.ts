// F-033 T090 (TS-27 parts; FR-042, SIM-MCK-12, US8-s12): after a read or a write CON-06 and CON-07 hold no page, row or cell, no token and
// no reference (the connector object is searched for every value it was given or sent back), their state report holds the breaker
// state and the limiter counts only, and no diagnostic line holds content.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createExcelWorkbooksConnector, type ExcelWorkbooksConnector } from "../../connectors/excel-workbooks";
import { createOnenoteNotesConnector, type OnenoteNotesConnector } from "../../connectors/onenote-notes";
import { createRequestContext, type ConnectorDiagnostic } from "../../connectors/shared/request-context";
import { createExcelWorkbooksMock } from "../../mocks/excel-workbooks/server";
import { createOnenoteNotesMock } from "../../mocks/onenote-notes/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { readJson, type OutlookSeed, type SeedRecord } from "../support/outlook-seed-files";

const notesSeed = readJson<OutlookSeed>("data/synthetic/seeds/sys-005.json");
const note = notesSeed.records.find((record) => record.itemId === "NOTE-001") as SeedRecord;
const notesOwner = note.ownerUserId;
const manager = new MockRunManager(100);
const diagnostics: ConnectorDiagnostic[] = [];
const held: string[] = [];
const closers: Array<() => Promise<void>> = [];
let notes: OnenoteNotesConnector;
let workbooks: ExcelWorkbooksConnector;

const CELL_TEXT = "Cell text that must not be kept";
const HEADER = "Header that must not be kept";

/** The connector as text, with every Map and Set opened, so a value hidden in either is found. */
const textOf = (connector: object): string => JSON.stringify(connector, (_key, value: unknown) => (value instanceof Map ? [...value.entries()] : value instanceof Set ? [...value] : value));

beforeAll(async () => {
  const notesMock = createOnenoteNotesMock({ manager });
  const workbooksMock = createExcelWorkbooksMock({ manager });
  const listeningNotes = await notesMock.listen(0);
  const listeningWorkbooks = await workbooksMock.listen(0);
  closers.push(listeningNotes.close, listeningWorkbooks.close);
  const options = { environment: "developer" as const, mode: "simulated", processingLocation: "Australia", caCertificatePem: listeningNotes.certificatePem, onDiagnostic: (diagnostic: ConnectorDiagnostic) => diagnostics.push(diagnostic) };
  notes = createOnenoteNotesConnector({ ...options, simulatedUrl: `${listeningNotes.url}/v1.0` });
  workbooks = createExcelWorkbooksConnector({ ...options, simulatedUrl: `${listeningWorkbooks.url}/v1.0` });

  const notesRun = notesMock.createRun();
  const noteContext = { identity: { kind: "signed-in" as const, reference: notesOwner }, userToken: notesRun.tokens[notesOwner], requestContext: createRequestContext() };
  const books = await notes.listOwnNotebooks(noteContext);
  if (books.status !== "success") throw new Error("the notebooks were not read");
  const sections = await notes.listSections(noteContext, books.value[0].notebookRef);
  if (sections.status !== "success") throw new Error("the sections were not read");
  const pages = await notes.listPages(noteContext, sections.value[0].sectionRef);
  if (pages.status !== "success") throw new Error("the pages were not read");
  const content = await notes.readPage(noteContext, pages.value.pages[0].pageRef);
  if (content.status !== "success") throw new Error("the page was not read");
  held.push(noteContext.userToken, books.value[0].notebookRef, sections.value[0].sectionRef, pages.value.pages[0].pageRef, content.value.text.slice(0, 40));

  const workbooksRun = workbooksMock.createRun();
  const steward = Object.keys(workbooksRun.tokens)[0];
  const workbookContext = { identity: { kind: "signed-in" as const, reference: steward }, userToken: workbooksRun.tokens[steward], requestContext: createRequestContext() };
  const written = await workbooks.writeListTable(workbookContext, {
    path: "Exports/NoCopy.xlsx", list: { columns: [{ header: HEADER, dataClass: "general" }], rows: [[CELL_TEXT]] }, about: [["List", "NoCopy"]], replaceExisting: true,
  });
  if (written.status !== "success") throw new Error("the workbook was not written");
  const read = await workbooks.readTable(workbookContext, "Exports/NoCopy.xlsx", "SRIHList", [{ header: HEADER, dataClass: "general" }]);
  if (read.status !== "success") throw new Error("the table was not read");
  held.push(workbookContext.userToken, CELL_TEXT, HEADER, "Exports/NoCopy.xlsx");
}, 60_000);
afterAll(async () => { await Promise.all(closers.map((close) => close())); });

describe("nothing is kept after a call (FR-042)", () => {
  it.each([["CON-06", () => notes], ["CON-07", () => workbooks]])("%s holds none of what it was given or sent back", (_name, connector) => {
    expect(held.length).toBeGreaterThanOrEqual(8);
    const text = textOf(connector());
    for (const value of held) expect(text.includes(value), value.slice(0, 20)).toBe(false);
  });

  it.each([["CON-06", () => notes], ["CON-07", () => workbooks]])("the %s state report holds only the breaker state and the limiter counts", (_name, connector) => {
    const report = (connector() as unknown as { stateReport(): { breaker: string; limiterCounts: Record<string, number> } }).stateReport();
    expect(Object.keys(report).sort()).toEqual(["breaker", "limiterCounts"]);
    expect(["closed", "open"]).toContain(report.breaker);
    for (const count of Object.values(report.limiterCounts)) expect(typeof count).toBe("number");
  });

  it("no diagnostic line holds a token, a reference, a page, a header or a cell", () => {
    expect(diagnostics.length).toBeGreaterThanOrEqual(6);
    const log = JSON.stringify(diagnostics);
    for (const value of held) expect(log.includes(value), value.slice(0, 20)).toBe(false);
  });
});
