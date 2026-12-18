// F-033 T088 (TS-32; FR-036, FR-037, FR-045, SIM-CON-05, NFR-INT-03, NFR-AVL-11, NFR-PERF-10, US8-s1 to US8-s6, US8-s14): the fault
// modes of CON-06 and CON-07 against their mocks, one run for each test. Throttled waits the `Retry-After` time, retries and
// returns the item once; down beyond the limit opens the breaker, answers `unavailable` without a request reaching the mock, and
// carries on when the service is back; slow is `timeout` and a retry makes no second file; duplicate gives each item once; bad data
// is `bad_data` for that call only; a test-only request limit makes the limiter refuse before any request; every failure uses one
// of the nine shared categories. The limits are lowered by the test-only `lowerLimits` setting so a test takes a second, not a minute.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createExcelWorkbooksConnector, type ExcelWorkbooksConnector } from "../../connectors/excel-workbooks";
import { createOnenoteNotesConnector, type OnenoteNotesConnector } from "../../connectors/onenote-notes";
import { createRequestContext, type ConnectorDiagnostic } from "../../connectors/shared/request-context";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { GraphConnectorLimits } from "../../connectors/shared/call-guard";
import { createExcelWorkbooksMock, type ExcelWorkbooksMock } from "../../mocks/excel-workbooks/server";
import { createOnenoteNotesMock, type OnenoteNotesMock } from "../../mocks/onenote-notes/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { readJson, type OutlookSeed, type SeedRecord } from "../support/outlook-seed-files";

const NINE_CATEGORIES = ["timeout", "unavailable", "throttled", "unauthorised", "forbidden", "not_found", "conflict", "bad_data", "duplicate"];
const SHORT: Partial<GraphConnectorLimits> = { attemptTimeoutMilliseconds: 300, backOffMilliseconds: 5, breakerFailureThreshold: 2, breakerOpenMilliseconds: 400 };
const failureCategories: string[] = [];

const notesSeed = readJson<OutlookSeed>("data/synthetic/seeds/sys-005.json");
const notesOwner = (notesSeed.records.find((record) => record.itemId === "NOTE-001") as SeedRecord).ownerUserId;
const workbookSeed = readJson<OutlookSeed>("data/synthetic/seeds/sys-022.json");
const master = workbookSeed.records.find((record) => record.itemId === "WB-SE-MASTER") as SeedRecord;
const steward = master.ownerUserId;
const masterPath = String(master.mockSeedForm.workbookPath);
const masterTable = (master.realInterfaceForm.tables as Array<{ name: string; columns: string[]; rows: unknown[][] }>)[0];

const manager = new MockRunManager(100);
let notesMock: OnenoteNotesMock;
let workbooksMock: ExcelWorkbooksMock;
let notesUrl: string;
let workbooksUrl: string;
let certificatePem: string;
let closeAll: Array<() => Promise<void>> = [];

/** One connector under test, seen only through what both of them have in common. */
interface Subject {
  name: string;
  /** A fresh run of the mock, and a connector made with the settings given. */
  start(extra?: { lowerLimits?: Partial<GraphConnectorLimits>; requestLimit?: { requests: number; unit: "second" | "minute" | "hour" } }): Started;
}
interface Started {
  runId: string;
  setFault(mode: string): void;
  /** One read that makes one request: the first notebook list, or the first table-by-path lookup. */
  read(): Promise<ConnectorResult<unknown>>;
  /** How many requests the mock has seen on the run. */
  requestsSeen(): number;
  health(): Promise<{ state: string; breaker: string }>;
  diagnostics: ConnectorDiagnostic[];
}

const note = (result: ConnectorResult<unknown>): ConnectorResult<unknown> => {
  if (result.status === "failure") failureCategories.push(result.error.category);
  return result;
};

const notes: Subject = {
  name: "CON-06 (notes)",
  start(extra = {}) {
    const { runId, tokens } = notesMock.createRun();
    const diagnostics: ConnectorDiagnostic[] = [];
    const connector: OnenoteNotesConnector = createOnenoteNotesConnector({
      environment: "developer", mode: "simulated", simulatedUrl: notesUrl, processingLocation: "Australia", caCertificatePem: certificatePem,
      onDiagnostic: (diagnostic) => diagnostics.push(diagnostic), ...extra,
    });
    const context = { identity: { kind: "signed-in" as const, reference: notesOwner }, userToken: tokens[notesOwner], requestContext: createRequestContext() };
    return {
      runId, diagnostics,
      setFault: (mode) => { manager.setFault(runId, mode as never); },
      read: async () => note(await connector.listOwnNotebooks(context)),
      requestsSeen: () => notesMock.requestLog(runId).length,
      health: () => connector.health(),
    };
  },
};

const workbooks: Subject = {
  name: "CON-07 (workbooks)",
  start(extra = {}) {
    const { runId, tokens } = workbooksMock.createRun();
    const diagnostics: ConnectorDiagnostic[] = [];
    const connector: ExcelWorkbooksConnector = createExcelWorkbooksConnector({
      environment: "developer", mode: "simulated", simulatedUrl: workbooksUrl, processingLocation: "Australia", caCertificatePem: certificatePem,
      onDiagnostic: (diagnostic) => diagnostics.push(diagnostic), ...extra,
    });
    const context = { identity: { kind: "signed-in" as const, reference: steward }, userToken: tokens[steward], requestContext: createRequestContext() };
    const columns = [{ header: masterTable.columns[0], dataClass: "general" }];
    return {
      runId, diagnostics,
      setFault: (mode) => { manager.setFault(runId, mode as never); },
      read: async () => note(await connector.readTable(context, masterPath, masterTable.name, columns)),
      requestsSeen: () => workbooksMock.requestLog(runId).length,
      health: () => connector.health(),
    };
  },
};

beforeAll(async () => {
  notesMock = createOnenoteNotesMock({ manager, slowDelayMilliseconds: 1_000, retryAfterSeconds: 1 });
  workbooksMock = createExcelWorkbooksMock({ manager, slowDelayMilliseconds: 1_000, retryAfterSeconds: 1 });
  const listeningNotes = await notesMock.listen(0);
  const listeningWorkbooks = await workbooksMock.listen(0);
  certificatePem = listeningNotes.certificatePem;
  notesUrl = `${listeningNotes.url}/v1.0`;
  workbooksUrl = `${listeningWorkbooks.url}/v1.0`;
  closeAll = [listeningNotes.close, listeningWorkbooks.close];
});
afterAll(async () => { await Promise.all(closeAll.map((close) => close())); });

describe.each([notes, workbooks])("$name fault modes", (subject) => {
  it("throttled: waits the Retry-After time, retries, and returns the item once (US8-s1)", async () => {
    const started = subject.start({ lowerLimits: SHORT });
    started.setFault("throttled");
    // The service recovers while the connector is waiting out the Retry-After of one second.
    setTimeout(() => started.setFault("none"), 300);
    const begun = Date.now();
    const result = await started.read();
    expect(result.status).toBe("success");
    expect(Date.now() - begun).toBeGreaterThanOrEqual(950);
    expect(started.diagnostics.at(-1)?.retryCount).toBeGreaterThanOrEqual(1);
  }, 15_000);

  it("throttled for longer than the call may wait: throttled, naming the wait, not a time-out (US8-s1)", async () => {
    const started = subject.start({ lowerLimits: { ...SHORT, callBudgetMilliseconds: 600 } });
    started.setFault("throttled");
    const result = await started.read();
    expect(result.status === "failure" && result.error.category).toBe("throttled");
    expect(result.status === "failure" && result.error.retryAfterMilliseconds).toBeGreaterThanOrEqual(1_000);
  }, 15_000);

  it("down beyond the limit: unavailable, the breaker opens, nothing reaches the mock while it is open, and the next call works once the service is back (US8-s2, US8-s14)", async () => {
    const started = subject.start({ lowerLimits: SHORT });
    started.setFault("down");
    for (let call = 0; call < 2; call += 1) {
      const failed = await started.read();
      expect(failed.status === "failure" && failed.error.category).toBe("unavailable");
    }
    expect((await started.health()).breaker).toBe("open");
    const seen = started.requestsSeen();
    const refused = await started.read();
    expect(refused.status === "failure" && refused.error.category).toBe("unavailable");
    expect(started.requestsSeen()).toBe(seen);

    // Nothing was lost: once the open period ends and the service is back, the same call goes through.
    started.setFault("none");
    await new Promise((resolve) => setTimeout(resolve, 450));
    expect((await started.read()).status).toBe("success");
    expect((await started.health()).breaker).toBe("closed");
  }, 20_000);

  it("slow: a time-out, and trying again afterwards gives one answer (US8-s3)", async () => {
    const started = subject.start({ lowerLimits: SHORT });
    started.setFault("slow");
    const slow = await started.read();
    expect(slow.status === "failure" && slow.error.category).toBe("timeout");
    started.setFault("none");
    await new Promise((resolve) => setTimeout(resolve, 1_100));
    const again = await started.read();
    expect(again.status).toBe("success");
  }, 20_000);

  it("bad data: bad_data for that call only, and the next call is unharmed (US8-s5)", async () => {
    const started = subject.start({ lowerLimits: SHORT });
    started.setFault("bad_data");
    const bad = await started.read();
    expect(bad.status === "failure" && bad.error.category).toBe("bad_data");
    expect("value" in bad).toBe(false);
    started.setFault("none");
    expect((await started.read()).status).toBe("success");
  }, 15_000);

  it("duplicate: the item comes once (US8-s4)", async () => {
    const started = subject.start({ lowerLimits: SHORT });
    started.setFault("duplicate");
    const result = await started.read();
    expect(result.status).toBe("success");
    if (result.status !== "success") return;
    const text = JSON.stringify(result.value);
    const references = [...text.matchAll(/"(?:notebookRef|rowIndex)":("[^"]+"|\d+)/g)].map((match) => match[1]);
    expect(new Set(references).size).toBe(references.length);
  }, 15_000);

  it("a test-only request limit makes the limiter refuse before any request is sent (US8-s6, NFR-PERF-10)", async () => {
    // Two a minute, halved to one: the second call is refused with the wait until the window ends.
    const started = subject.start({ lowerLimits: SHORT, requestLimit: { requests: 2, unit: "minute" } });
    const first = started.read();
    await first;
    const seen = started.requestsSeen();
    const refused = await started.read();
    expect(refused.status === "failure" && refused.error.category).toBe("throttled");
    expect(refused.status === "failure" && refused.error.retryAfterMilliseconds).toBeGreaterThan(0);
    expect(started.requestsSeen()).toBe(seen);
  }, 15_000);
});

describe("CON-07 writes: a time-out makes no second file (US8-s3)", () => {
  it("a write that timed out is not repeated by the connector, and writing it again leaves one file", async () => {
    const { runId, tokens } = workbooksMock.createRun();
    const connector = createExcelWorkbooksConnector({
      environment: "developer", mode: "simulated", simulatedUrl: workbooksUrl, processingLocation: "Australia", caCertificatePem: certificatePem, lowerLimits: SHORT,
    });
    const context = { identity: { kind: "signed-in" as const, reference: steward }, userToken: tokens[steward], requestContext: createRequestContext() };
    const request = {
      path: "Exports/Faults.xlsx", list: { columns: [{ header: "Name", dataClass: "general" }], rows: [["A"], ["B"]] }, about: [["List", "Faults"] as [string, string]], replaceExisting: true,
    };
    manager.setFault(runId, "slow");
    const slow = note(await connector.writeListTable(context, request));
    expect(slow.status).toBe("failure");
    manager.setFault(runId, "none");
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    const again = await connector.writeListTable(context, request);
    expect(again.status).toBe("success");
    expect(workbooksMock.drive(runId, steward).filter((item) => item.path === request.path)).toHaveLength(1);
  }, 30_000);
});

describe("every failure uses one of the nine shared categories (US8-s14)", () => {
  it("saw only the nine", () => {
    expect(failureCategories.length).toBeGreaterThan(0);
    expect(failureCategories.filter((category) => !NINE_CATEGORIES.includes(category))).toEqual([]);
  });
});
