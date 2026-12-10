// F-026 T051 (TS-12; FR-012, FS-ACC-08, SC-005): every restricted row the store returned is logged, also when it is not on
// the page shown (research R-11). For each tester, one list request of page size 1 is made: the access log entries of that
// request name exactly the cases that must be logged (`expectedLoggedOf`), not only the row in the reply.
// The restricted case's row says `sensitivity: restricted`. When the log cannot be written the door answers 503
// `log_unavailable` and no row.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { accountabilityKey, callDoor, caseItemId, caseIds, testerId, viewById } from "../support/accountability-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

type LoggedTester = keyof ReturnType<typeof accountabilityKey>["logged"];

/** The case ids named by the access log entries of one request. */
function loggedCasesOf(requestId: string): string[] {
  const entries = system.records.accessLogRows().filter((row) => Object.values(row).includes(requestId)).map((row) => JSON.stringify(row));
  return [...caseIds()].filter(([itemId]) => entries.some((entry) => entry.includes(itemId))).map(([, caseId]) => caseId).sort();
}

/**
 * The cases a read by this tester must log. F-006 logs a read of a restricted record and of a record in a ring-fenced
 * scope; the seeded access settings fence `retail-facing`. The key's `logged` lists the restricted cases only, so the
 * visible Retail-facing cases are added here (recorded in implementation-notes.md for a person). A case the tester may
 * not open is never expected, and must never be logged as read.
 */
function expectedLoggedOf(tester: LoggedTester): string[] {
  const absent = new Set(viewById(`ACV-VIEW-${tester.toUpperCase()}-STATUS-ALL`).expected.absentCaseIds as string[]);
  const fenced = accountabilityKey().items.filter((item) => item.scope === "retail-facing" && item.removed === null && !absent.has(item.caseId));
  return [...new Set([...accountabilityKey().logged[tester], ...fenced.map((item) => item.caseId)])].sort();
}

describe("TS-12 restricted reads are logged (FR-012)", () => {
  it.each(Object.keys(accountabilityKey().logged) as LoggedTester[])("fs_acc_08 %s: the log names exactly the key's restricted cases", async (tester) => {
    const requestId = randomUUID();
    const reply = await callDoor(system, await system.tokenFor(testerId(tester)), "listAccountabilityItems", { status: "all", pageSize: "1" }, requestId);
    expect(reply.status, reply.text).toBe(200);
    expect((reply.body.rows as unknown[]).length).toBe(1);
    expect(loggedCasesOf(requestId)).toEqual(expectedLoggedOf(tester));
  }, 120_000);

  it("fr_012 the restricted case's row says it is restricted", async () => {
    const reply = await callDoor(system, await system.tokenFor(testerId("engagerOwner")), "listAccountabilityItems", { status: "all", pageSize: "100" });
    const rows = reply.body.rows as Array<{ id: string; sensitivity: string }>;
    expect(rows.find((row) => row.id === caseItemId("ACV-RESTRICTED"))?.sensitivity).toBe("restricted");
  }, 120_000);

  it("fr_012 a log that cannot be written gives 503 log_unavailable and no row", async () => {
    const token = await system.tokenFor(testerId("engagerOwner"));
    system.records.setAccessLogWritable(false);
    try {
      const refused = await callDoor(system, token, "listAccountabilityItems", { status: "all" });
      expect([refused.status, refused.body.type]).toEqual([503, "urn:srih:problem:log_unavailable"]);
      expect(refused.body.rows).toBeUndefined();
    } finally {
      system.records.setAccessLogWritable(true);
    }
  }, 120_000);
});
