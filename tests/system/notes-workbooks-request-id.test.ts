// F-033 T090 (TS-36; FR-041, SIM-MCK-12, US8-s10): one request id, from the web app's call to the mock's request log, for an
// import step, an export and a notebook list (the page read). The id is in the backend's log line, in the connector's diagnostic
// line and in the mock's request log, on the started system.
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { exportList, keyExports, resetExports, workbookRequests } from "../support/export-calls";
import { importStep, notesOf, OWNER_A, resetNotes } from "../support/onenote-calls";

let system: StartedSystem;
let lines: string[] = [];
beforeAll(async () => { system = await startSystem({ profilePath: profileWithBackendRateLimit(9_000), outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** Everything written to standard output while one call runs: the backend and the connectors log there. */
async function capturing(call: () => Promise<DoorReply>): Promise<DoorReply> {
  lines = [];
  const original = process.stdout.write.bind(process.stdout);
  const spy = vi.spyOn(process.stdout, "write").mockImplementation(((chunk: string | Uint8Array, ...rest: unknown[]) => {
    lines.push(...String(chunk).split("\n").filter((line) => line !== ""));
    return original(chunk as never, ...(rest as []));
  }) as typeof process.stdout.write);
  try {
    return await call();
  } finally {
    spy.mockRestore();
  }
}

const notesRequests = () => notesOf(system).mock.requestLog(notesOf(system).runId);

function expectThreeLogs(reply: DoorReply, source: "onenote-notes-connector" | "excel-workbooks-connector", mockSees: (id: string) => number, label: string): void {
  expect(reply.status, `${label}: ${reply.text}`).toBe(200);
  expect(reply.headers["x-request-id"], label).toBe(reply.requestId);
  expect(lines.filter((line) => line.includes(reply.requestId) && line.includes("sign_in.succeeded")), `${label}: backend log line`).toHaveLength(1);
  expect(lines.filter((line) => line.includes(reply.requestId) && line.includes(source)).length, `${label}: connector diagnostic line`).toBeGreaterThan(0);
  expect(mockSees(reply.requestId), `${label}: mock request log`).toBeGreaterThan(0);
}

describe("TS-36 one request id through the logs", () => {
  it("fr_041 a notebook list and an import step carry the id into the notes connector and the notes mock", async () => {
    resetNotes(system);
    const token = await system.tokenFor(OWNER_A);
    const list = await capturing(() => callBackend(system, token, "GET", "/api/v1/onenote/notebooks", {}));
    expectThreeLogs(list, "onenote-notes-connector", (id) => notesRequests().filter((entry) => entry.requestId === id).length, "notebook list");
    const notebook = (list.body as { notebooks: Array<{ notebookRef: string }> }).notebooks[0].notebookRef;
    const step = await capturing(() => importStep(system, OWNER_A, { notebooks: [notebook] }));
    expectThreeLogs(step, "onenote-notes-connector", (id) => notesRequests().filter((entry) => entry.requestId === id).length, "import step");
  });

  it("fr_041 an export carries the id into the workbooks connector and the workbooks mock", async () => {
    resetExports(system);
    const entry = keyExports.find((candidate) => candidate.allowed);
    if (!entry) throw new Error("the answer key has no allowed export");
    const reply = await capturing(() => exportList(system, entry.userId, { listId: entry.listId }));
    expectThreeLogs(reply, "excel-workbooks-connector", (id) => workbookRequests(system).filter((logged) => logged.requestId === id).length, "export");
  });

  it("fr_041 no diagnostic line holds a cell, a path or a page", () => {
    const diagnosticLines = lines.filter((line) => line.includes("-connector"));
    expect(diagnosticLines.length).toBeGreaterThan(0);
    for (const line of diagnosticLines) expect(line).not.toMatch(/\.xlsx|SRIHList|Minutes\. Attendees/);
  });
});
