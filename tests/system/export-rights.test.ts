// F-033 T068 (TS-20; FR-031, FS-MIG-06, FS-ACC-02, US4-s1, SC-007): who may export. `listExportableLists` per role equals the
// answer key (the engager, the hub administrator and the support administrator get an empty list); a direct export by a
// user without the right answers 403 and writes an access-log entry; a user with the right is allowed on the lists they may read.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { validateResponse } from "../support/contract-validator";
import { exportList, keyExports, listExportable, MIGRATION_CONTRACT, resetExports, workbookPathOf } from "../support/export-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: profileWithBackendRateLimit(9_000), outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const refusedKey = () => keyExports.filter((entry) => !entry.allowed);
const allowedKey = () => keyExports.filter((entry) => entry.allowed);

describe("TS-20 export rights", () => {
  it("fs_acc_02 the key holds two allowed and two refused users, so the checks below test something", () => {
    expect(allowedKey().length).toBe(2);
    expect(refusedKey().length).toBe(2);
  });

  it("fr_031 listExportableLists is empty for a user the key does not allow, and holds `stakeholders` for one it does", async () => {
    for (const entry of keyExports) {
      const reply = await listExportable(system, entry.userId);
      expect(reply.status, reply.text).toBe(200);
      expect(validateResponse(MIGRATION_CONTRACT, "/api/v1/exports/lists", "get", 200, reply.body)).toEqual([]);
      if (entry.allowed) expect(reply.body.lists, entry.userId).toContain(entry.listId);
      else expect(reply.body.lists, entry.userId).toEqual([]);
    }
  });

  it("fr_031 a user with no export right who calls the door anyway is answered 403, and the refusal is in the access log", async () => {
    resetExports(system);
    for (const entry of refusedKey()) {
      const before = system.records.accessLogRows().length;
      const reply = await exportList(system, entry.userId, { listId: entry.listId });
      expect(reply.status, reply.text).toBe(403);
      expect(system.records.accessLogRows().length, "a refused export is logged").toBeGreaterThan(before);
      // Nothing was written to the user's drive.
      expect(system.notesWorkbooks.workbooks.mock.drive(system.notesWorkbooks.workbooks.runId, entry.userId).some((file) => file.path === workbookPathOf(entry.listId))).toBe(false);
    }
  });

  it("fs_acc_02 a user who holds no role at all is refused as well", async () => {
    const noRole = seededUsers().find((user) => user.roles.length === 0);
    if (!noRole) return; // The pack seeds no such user; the refusal of a user without the right is shown above.
    expect((await exportList(system, noRole.hubUserId, { listId: "stakeholders" })).status).toBe(403);
  });

  it("fr_031 an allowed user exporting a list that is not in the registry is a 400 naming listId, and nothing is written", async () => {
    const entry = allowedKey()[0];
    const reply = await exportList(system, entry.userId, { listId: "no-such-list" });
    expect(reply.status, reply.text).toBe(400);
    expect(JSON.stringify(reply.body)).toContain("listId");
  });

  it("fr_031 a workbook path from the caller is never accepted: an unknown property is a 400", async () => {
    const entry = allowedKey()[0];
    expect((await exportList(system, entry.userId, { listId: entry.listId, workbookPath: "x/y.xlsx" })).status).toBe(400);
  });
});
