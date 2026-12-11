// F-024 T031 (TS-30 counting part; NFR-001, NFR-PERF-02, NFR-PERF-10): the store calls of each document door stay within the
// budgets of nfr-verification-plan.md. Calls are counted in the records mock's request log by request id; the file
// store's own calls are counted in the documents mock's log. Fully green at T091.
// - listRecordDocuments <= 20 (<= 25 with `role`; <= 8 on the Local pack without it), getDocument <= 14,
//   listDocumentHistory <= 5, openDocumentContent <= 4 store calls, 1 download and 1 log write,
//   uploadDocument <= 9 store calls and 1 file store.
// - How calls are counted (coordinator under DLG-001, 10 Dec 2026): as the plan's openDocumentContent line counts them.
//   A change set is one store call, so the mock's note of each write inside it is not counted again. Access-log writes
//   are counted on their own line, and each door has a stated number of them, so an extra log write still fails.
// - No polling: a quiet system makes no document call by itself. No cross-user cache: a user who may not open a document
//   gets a 404 straight after another user read it.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  documentDoors, documentLayout, keyPages, laidDocument, READ_CASES, requireAddress, uploadBodyOf, uploadCase, userOf,
} from "../support/document-doors";
import { removeRoleLensRows } from "../support/f015-role-lens-rows";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const READ_BUDGETS: Record<string, number> = {
  // The Local pack holds about 80 documents, so the tab has its tighter Local budget.
  listRecordDocuments: 8,
  getDocument: 14,
  listDocumentHistory: 5,
  openDocumentContent: 4,
  getDocumentSettings: 3,
};
const TAB_WITH_ROLE_BUDGET = 25;
const UPLOAD_BUDGET = 9;

/**
 * Access-log writes stated for each case (F-006, FR-015). The read cases are of general documents, which are not logged.
 * A restricted document's content read is logged once. An upload logs its `allowed` entry before the change and a
 * second entry naming the new record after it (a create's first entry names no record).
 */
const GENERAL_READ_LOG_WRITES = 0;
const RESTRICTED_READ_LOG_WRITES = 1;
const UPLOAD_LOG_WRITES = 2;

const isLogWrite = (outcome: string) => outcome.startsWith("createAccessLogEntry:");
/** The records mock notes each write inside a change set as well as the change set itself. */
const isWriteInsideChangeSet = (outcome: string) => outcome.startsWith("applyChangeSet:write:");

/** Every records-mock request made for one reply. */
const recordRequestsOf = (reply: DoorReply) => system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId);
/** Store calls made for one reply: a change set once, access-log writes left out (they are counted by logWritesOf). */
const recordCallsOf = (reply: DoorReply) => recordRequestsOf(reply).filter((entry) => !isLogWrite(entry.outcome) && !isWriteInsideChangeSet(entry.outcome));
const logWritesOf = (reply: DoorReply) => recordRequestsOf(reply).filter((entry) => isLogWrite(entry.outcome));
const fileCallsOf = (reply: DoorReply, operation: string) => system.documents.requestLog().filter((entry) => entry.requestId === reply.requestId && entry.operation === operation);

function expectWithin(reply: DoorReply, status: number, budget: number, logWrites: number, door: string): void {
  expect(reply.status, `${door}: ${reply.text.slice(0, 200)}`).toBe(status);
  const made = recordCallsOf(reply);
  expect(made.length, door).toBeGreaterThan(0);
  // The calls are named in the failure message, so an overrun says which read caused it.
  expect(made.length, `${door}: ${made.map((entry) => JSON.stringify(entry)).join(" ")}`).toBeLessThanOrEqual(budget);
  expect(logWritesOf(reply).length, `${door} access-log writes`).toBe(logWrites);
}

describe("TS-30 store calls per document door (NFR-PERF-02)", () => {
  it.each(READ_CASES.map((readCase) => [readCase.door, readCase] as const))("nfr_perf_02 %s is within its budget", async (door, readCase) => {
    const reply = await readCase.call(system, await system.tokenFor(readCase.user()));
    expectWithin(reply, 200, READ_BUDGETS[door], GENERAL_READ_LOG_WRITES, door);
  });

  it("nfr_perf_02 a title search and a type filter add no store calls, and a role filter stays within 25", async () => {
    // F-015 (FR-018) adds 21 role links from this person, and the tab reads each linked record once more. The budget is of
    // F-024's own rows: F-015's rows are taken out of the run first (tests/support/f015-role-lens-rows.ts). The budget is unchanged.
    removeRoleLensRows(system.records);
    const token = await system.tokenFor(userOf("lead"));
    const parent = laidDocument("DOC-PERSON-ROLES").parent;
    const plain = await documentDoors.tab(system, token, parent.kind, parent.id);
    const filtered = await documentDoors.tab(system, token, parent.kind, parent.id, { q: "paper roles", type: "technical-document" });
    expect(recordCallsOf(filtered).length).toBeLessThanOrEqual(recordCallsOf(plain).length);
    const person = documentLayout().recordAt({ kind: "person", scope: "network", level: "general" });
    const byRole = await documentDoors.tab(system, token, "person", person.id, { role: documentLayout().roleIdOf("Regulator") });
    expectWithin(byRole, 200, TAB_WITH_ROLE_BUDGET, GENERAL_READ_LOG_WRITES, "listRecordDocuments with role");
  });

  it("nfr_perf_02 opening a file is one download and one log write beside its 4 store calls", async () => {
    const token = await system.tokenFor(userOf("lead"));
    // A restricted document, so the read is logged first (FR-015).
    const restricted = keyPages().find((page) => page.caseId === "DOC-MINLET-NETWORK" && page.persona === "lead")!;
    const reply = await documentDoors.content(system, token, requireAddress(system, restricted.documentId));
    expectWithin(reply, 200, READ_BUDGETS.openDocumentContent, RESTRICTED_READ_LOG_WRITES, "openDocumentContent");
    expect(fileCallsOf(reply, "getItemContent")).toHaveLength(1);
    const logged = system.records.accessLogRows().filter((row) => JSON.stringify(row).includes(reply.requestId));
    expect(logged.length, "the restricted read is logged once").toBe(1);
  });

  it("nfr_perf_02 an upload makes at most 9 store calls, its 2 log writes and one file store", async () => {
    system.records.reset();
    const token = await system.tokenFor(userOf("lead"));
    const reply = await documentDoors.upload(system, token, uploadBodyOf(uploadCase("UPL-TXT-OK")));
    expectWithin(reply, 201, UPLOAD_BUDGET, UPLOAD_LOG_WRITES, "uploadDocument");
    expect(fileCallsOf(reply, "uploadSmallFile")).toHaveLength(1);
  });
});

describe("TS-30 no polling and no cross-user cache (NFR-PERF-02)", () => {
  it("nfr_perf_02 a quiet system makes no document call by itself", async () => {
    const before = system.documents.requestLog().length;
    const callsBefore = system.records.requestLog().length;
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    expect(system.documents.requestLog().length).toBe(before);
    expect(system.records.requestLog().length).toBe(callsBefore);
  });

  it("fs_acc_04 a user who may not open a document gets the 404 straight after one who may has read it", async () => {
    const page = keyPages().find((entry) => entry.expected.status === 404 && keyPages().some((other) => other.documentId === entry.documentId && other.expected.status === 200));
    if (!page) throw new Error("The key has no document that one persona may open and another may not.");
    const opener = keyPages().find((entry) => entry.documentId === page.documentId && entry.expected.status === 200)!;
    const address = requireAddress(system, page.documentId);
    const first = await documentDoors.get(system, await system.tokenFor(userOf(opener.persona)), address);
    expect(first.status).toBe(200);
    const second = await documentDoors.get(system, await system.tokenFor(userOf(page.persona)), address);
    expect(second.status).toBe(404);
    expect(second.text).not.toContain(page.documentId);
  });
});
