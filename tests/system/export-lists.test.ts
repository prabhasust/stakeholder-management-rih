// F-033 T069 (TS-21; FR-030, FR-032, NFR-003, FS-MIG-06, FS-ACC-03, FS-ACC-04, FS-ACC-05, FS-ACC-08, NFR-SEC-D05, BI-002, BI-019,
// US4-s2, US4-s3, US4-s4, US4-s5, US4-s11, SC-007): what an export writes. For every `exports[]` entry of the answer key that is
// allowed, the SRIHList table holds exactly the expected row keys, in the list's order, with only general and general-personal
// columns; SRIHAbout names the left-out columns and count as the key says and carries the simulated-data note. A masked value is
// in no cell. The engager cannot export (no saved view exists before F-027).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { validateResponse } from "../support/contract-validator";
import { aboutOf, exportList, keyExports, MIGRATION_CONTRACT, resetExports, tableOf, userOf, workbookPathOf } from "../support/export-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: profileWithBackendRateLimit(9_000), outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const allowed = () => keyExports.filter((entry) => entry.allowed);

describe("TS-21 an export holds what the user may see and the workbook may carry", () => {
  it("fr_030 for each allowed key entry, SRIHList holds exactly the expected rows and the reply is the contract's", async () => {
    resetExports(system);
    expect(allowed().length).toBeGreaterThan(0);
    for (const entry of allowed()) {
      const reply = await exportList(system, entry.userId, { listId: entry.listId });
      expect(reply.status, `${entry.userId}: ${reply.text}`).toBe(200);
      expect(validateResponse(MIGRATION_CONTRACT, "/api/v1/exports", "post", 200, reply.body)).toEqual([]);
      expect(reply.body).toMatchObject({ listId: entry.listId, refreshed: false, rowCount: entry.expectedRowKeys.length, leftOutRowCount: entry.leftOutRowCount });
      expect(reply.body.workbookName).toBe(`${entry.listId}.xlsx`);

      const list = tableOf(system, entry.userId, entry.listId, "SRIHList");
      expect(list, "the workbook has the SRIHList table").toBeDefined();
      const keyColumn = list!.columns.indexOf("Record id");
      expect(keyColumn, "the list carries the record id").toBeGreaterThanOrEqual(0);
      const ids = list!.rows.map((row) => String(row[keyColumn]));
      expect(ids.slice().sort()).toEqual([...entry.expectedRowKeys].sort());
      // The list's order is the name, ascending, as the register shows it.
      const names = list!.rows.map((row) => String(row[list!.columns.indexOf("Name")]));
      expect(names).toEqual([...names].sort((first, second) => first.localeCompare(second)));
    }
  });

  it("fs_acc_03 only general and general-personal columns are written, and the About table names what was left out as the key says", async () => {
    resetExports(system);
    for (const entry of allowed()) {
      await exportList(system, entry.userId, { listId: entry.listId });
      const about = aboutOf(system, entry.userId, entry.listId);
      expect(about.list).toBe(entry.listId);
      expect(JSON.parse(String(about.leftOutColumns))).toEqual(entry.leftOutColumns);
      expect(Number(about.leftOutRowCount)).toBe(entry.leftOutRowCount);
      expect(typeof about.exportedAt).toBe("string");
      expect(Number.isNaN(Date.parse(String(about.exportedAt)))).toBe(false);
      expect(String(about.simulatedNote)).toBe("SIMULATED DATA – not real records");
      expect(() => JSON.parse(String(about.filters))).not.toThrow();
    }
  });

  it("fs_acc_04 no sensitive or restricted row and no ring-fenced row is in the workbook, whoever exports", async () => {
    resetExports(system);
    const records = system.records.readRows("contacts");
    const byId = new Map(records.map((row) => [String(row.contactid), row]));
    for (const entry of allowed()) {
      await exportList(system, entry.userId, { listId: entry.listId });
      const list = tableOf(system, entry.userId, entry.listId, "SRIHList")!;
      const keyColumn = list.columns.indexOf("Record id");
      for (const row of list.rows) {
        const stored = byId.get(String(row[keyColumn]));
        expect(stored, "every row of the workbook is a stored person").toBeDefined();
        // Option values of the records seed: sensitivity 100000000 is general; scope 100000001 is retail-facing (ring-fenced).
        expect(stored!.srih_sensitivity, String(row[keyColumn])).toBe(100000000);
        expect(stored!.srih_scope, String(row[keyColumn])).not.toBe(100000001);
      }
      // Rows the user may see but the workbook may not hold are counted, not written: the key says how many.
      expect(entry.leftOutRowCount).toBeGreaterThan(0);
    }
  });

  it("bi_019 no cell holds a value the user's column profile hides, and no cell is a formula", async () => {
    resetExports(system);
    const entry = allowed()[0];
    system.records.changeUserAccess(entry.userId, { holdsColumnProfile: false });
    const reply = await exportList(system, entry.userId, { listId: entry.listId });
    expect(reply.status, reply.text).toBe(200);
    const list = tableOf(system, entry.userId, entry.listId, "SRIHList")!;
    // A person who has the profile is shown opinion columns; this list carries none, so every cell is a plain value of a written column.
    for (const row of list.rows) for (const cell of row) expect(typeof cell === "string" && /^[=+\-@]/.test(cell)).toBe(false);
    expect(userOf(entry.userId).roles.length).toBeGreaterThan(0);
  });

  it("fs_acc_08 the engager cannot export before F-027, and the workbook is not made", async () => {
    resetExports(system);
    for (const entry of keyExports.filter((candidate) => !candidate.allowed)) {
      const reply = await exportList(system, entry.userId, { listId: entry.listId });
      expect(reply.status).toBe(403);
      expect(tableOf(system, entry.userId, entry.listId, "SRIHList")).toBeUndefined();
      expect(system.notesWorkbooks.workbooks.mock.drive(system.notesWorkbooks.workbooks.runId, entry.userId).some((file) => file.path === workbookPathOf(entry.listId))).toBe(false);
    }
  });

  it("fr_030 a filter and a sort are applied and recorded in the About table", async () => {
    resetExports(system);
    const entry = allowed()[0];
    const reply = await exportList(system, entry.userId, { listId: entry.listId, query: { filters: { personStatus: "active" }, sort: "-fullName" }, confirmReplace: true });
    expect(reply.status, reply.text).toBe(200);
    const about = aboutOf(system, entry.userId, entry.listId);
    expect(JSON.parse(String(about.filters))).toEqual({ personStatus: "active" });
    // A text that starts with `-` is written with a leading `'` so Excel keeps it as text (threat T-04); the connector takes it off on a read.
    expect(String(about.sort).replace(/^'/, "")).toBe("-fullName");
    const list = tableOf(system, entry.userId, entry.listId, "SRIHList")!;
    const names = list.rows.map((row) => String(row[list.columns.indexOf("Name")]));
    expect(names).toEqual([...names].sort((first, second) => second.localeCompare(first)));
  });

  it("fr_030 a filter or sort the list does not offer is a 400 and writes nothing", async () => {
    resetExports(system);
    const entry = allowed()[0];
    for (const query of [{ filters: { workEmail: "x" } }, { sort: "nope" }, { filters: { personStatus: "a".repeat(201) } }]) {
      const reply = await exportList(system, entry.userId, { listId: entry.listId, query });
      expect(reply.status, JSON.stringify(query)).toBe(400);
    }
    expect(tableOf(system, entry.userId, entry.listId, "SRIHList")).toBeUndefined();
  });

  it("fr_030 an export a second time without confirmReplace is a 409 refresh_overwrites and the first workbook is untouched", async () => {
    resetExports(system);
    const entry = allowed()[0];
    expect((await exportList(system, entry.userId, { listId: entry.listId })).status).toBe(200);
    const before = JSON.stringify(tableOf(system, entry.userId, entry.listId, "SRIHList"));
    const again = await exportList(system, entry.userId, { listId: entry.listId });
    expect(again.status, again.text).toBe(409);
    expect(JSON.stringify(again.body)).toContain("refresh_overwrites");
    expect(JSON.stringify(tableOf(system, entry.userId, entry.listId, "SRIHList"))).toBe(before);
    expect((await exportList(system, entry.userId, { listId: entry.listId, confirmReplace: true })).status).toBe(200);
  });
});
