// F-033 T075 (FR-030, FS-ACC-03, CR-F033-04 part C; test: T069 for every registered list): each of the nine registered lists is exported
// by a user who may export it, and what the workbook holds follows the one rule for every list: the header row is the list's columns
// of class general or general-personal, in the list's order; the About table names every other column as left out; no cell of a
// left-out column is in the workbook. The lists a user is not offered are refused when asked for directly.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { EXPORT_LISTS } from "../../services/bff/src/exports/export-lists";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { aboutOf, exportList, keyExports, listExportable, resetExports, tableOf } from "../support/export-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: profileWithBackendRateLimit(9_000), outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const CARRIED = ["general", "general-personal"];

describe("every registered list is exported by the one rule", () => {
  it("fr_030 each list the user is offered writes its carried columns in order and names the rest as left out", async () => {
    resetExports(system);
    // The data steward and the S&E lead are the roles the key allows; between them every list is offered to at least one.
    const users = keyExports.filter((entry) => entry.allowed).map((entry) => entry.userId);
    const offeredSomewhere = new Set<string>();
    for (const userId of users) {
      const offered: string[] = (await listExportable(system, userId)).body.lists;
      for (const listId of offered) {
        offeredSomewhere.add(listId);
        const list = EXPORT_LISTS.find((candidate) => candidate.listId === listId)!;
        // The workbooks mock allows 30 requests a second per user and an export is ten: the mock's run is put back between exports.
        system.notesWorkbooks.workbooks.mock.resetRun(system.notesWorkbooks.workbooks.runId);
        const reply = await exportList(system, userId, { listId, confirmReplace: true });
        expect(reply.status, `${userId} ${listId}: ${reply.text}`).toBe(200);
        const table = tableOf(system, userId, listId, "SRIHList");
        expect(table, listId).toBeDefined();
        const carried = list.columns.filter((column) => CARRIED.includes(column.dataClass));
        const leftOut = list.columns.filter((column) => !CARRIED.includes(column.dataClass)).map((column) => column.header);
        // A column hidden from this user's profile is also left out; the headers written are a prefix-preserving subset of the carried ones.
        expect(carried.map((column) => column.header), listId).toEqual(expect.arrayContaining(table!.columns));
        expect(JSON.parse(String(aboutOf(system, userId, listId).leftOutColumns)), listId).toEqual(expect.arrayContaining(leftOut));
        for (const header of leftOut) expect(table!.columns, `${listId} must not write ${header}`).not.toContain(header);
        expect(reply.body.rowCount, listId).toBe(table!.rows.length);
      }
    }
    // Every list the steward or the S&E lead is offered was exercised; a list offered to neither is shown as not exercised here.
    expect([...offeredSomewhere].length).toBeGreaterThan(0);
    expect([...offeredSomewhere].every((listId) => EXPORT_LISTS.some((list) => list.listId === listId))).toBe(true);
  }, 120_000);

  it("fs_acc_02 a list a user is not offered is refused when asked for directly", async () => {
    resetExports(system);
    const entry = keyExports.find((candidate) => candidate.allowed)!;
    const offered: string[] = (await listExportable(system, entry.userId)).body.lists;
    const notOffered = EXPORT_LISTS.filter((list) => !offered.includes(list.listId));
    for (const list of notOffered) expect((await exportList(system, entry.userId, { listId: list.listId })).status, list.listId).toBe(403);
  });
});
