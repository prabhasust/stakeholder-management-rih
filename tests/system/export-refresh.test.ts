// F-033 T070 (TS-23; FR-033, FS-ACC-09, NFR-INT-13, US4-s6, US4-s7, US4-s8): refreshing an export. After the user loses a scope a
// refresh removes those rows; `confirmReplace: false` is a 409 `refresh_overwrites` and writes nothing; a workbook that is not
// there is a 404; one user's refresh touches only their own drive; a tampered SRIHAbout filter is a 400 and writes nothing; and
// the hub holds no job, schedule or stored token for exports.
import { readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { validateResponse } from "../support/contract-validator";
import { aboutOf, exportList, keyExports, MIGRATION_CONTRACT, refreshList, resetExports, tableOf, workbookPathOf, workbookRequests } from "../support/export-calls";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: profileWithBackendRateLimit(9_000), outputFolder: undefined, write: () => undefined }); }, 320_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const allowed = () => keyExports.filter((entry) => entry.allowed);
const first = () => allowed()[0];
const second = () => allowed()[1];
const idsOf = (userId: string) => {
  const list = tableOf(system, userId, "stakeholders", "SRIHList")!;
  return list.rows.map((row) => String(row[list.columns.indexOf("Record id")]));
};

describe("TS-23 a refresh rewrites the user's own workbook with what they may see now", () => {
  it("fr_033 a refresh with confirmation gives the same rows when nothing changed, and the reply says refreshed", async () => {
    resetExports(system);
    await exportList(system, first().userId, { listId: "stakeholders" });
    const before = idsOf(first().userId);
    const reply = await refreshList(system, first().userId, { listId: "stakeholders", confirmReplace: true });
    expect(reply.status, reply.text).toBe(200);
    expect(validateResponse(MIGRATION_CONTRACT, "/api/v1/exports/refresh", "post", 200, reply.body)).toEqual([]);
    expect(reply.body).toMatchObject({ listId: "stakeholders", refreshed: true, workbookName: "stakeholders.xlsx" });
    expect(idsOf(first().userId)).toEqual(before);
  });

  it("us4_s6 after the user loses their scope a refresh removes the rows they can no longer see", async () => {
    resetExports(system);
    await exportList(system, first().userId, { listId: "stakeholders" });
    expect(idsOf(first().userId).length).toBe(first().expectedRowKeys.length);
    // The user keeps the role but holds a scope that has no person in it: the seeded people are in the network scope.
    system.records.changeUserAccess(first().userId, { scopes: ["retail-facing"] });
    const reply = await refreshList(system, first().userId, { listId: "stakeholders", confirmReplace: true });
    expect(reply.status, reply.text).toBe(200);
    const remaining = idsOf(first().userId);
    expect(remaining.every((id) => !first().expectedRowKeys.includes(id)), "no earlier row remains").toBe(true);
    expect(reply.body.rowCount).toBe(remaining.length);
    resetExports(system);
  });

  it("us4_s7 without confirmReplace a refresh is a 409 refresh_overwrites and the workbook is as it was", async () => {
    resetExports(system);
    await exportList(system, first().userId, { listId: "stakeholders" });
    const before = JSON.stringify([tableOf(system, first().userId, "stakeholders", "SRIHList"), aboutOf(system, first().userId, "stakeholders")]);
    const reply = await refreshList(system, first().userId, { listId: "stakeholders", confirmReplace: false });
    expect(reply.status, reply.text).toBe(409);
    expect(JSON.stringify(reply.body)).toContain("refresh_overwrites");
    expect(JSON.stringify([tableOf(system, first().userId, "stakeholders", "SRIHList"), aboutOf(system, first().userId, "stakeholders")])).toBe(before);
  });

  it("us4_s8 a workbook that is no longer in the drive is a 404 and nothing is created", async () => {
    resetExports(system);
    const reply = await refreshList(system, first().userId, { listId: "stakeholders", confirmReplace: true });
    expect(reply.status, reply.text).toBe(404);
    expect(tableOf(system, first().userId, "stakeholders", "SRIHList")).toBeUndefined();
  });

  it("fs_acc_09 one user's refresh touches only their own drive; a user with no workbook is a 404 although another user has one", async () => {
    resetExports(system);
    await exportList(system, first().userId, { listId: "stakeholders" });
    const workbooks = system.notesWorkbooks.workbooks;
    const writesBefore = workbookRequests(system).length;
    const other = await refreshList(system, second().userId, { listId: "stakeholders", confirmReplace: true });
    expect(other.status, other.text).toBe(404);
    expect(system.notesWorkbooks.workbooks.mock.drive(workbooks.runId, second().userId).some((file) => file.path === workbookPathOf("stakeholders"))).toBe(false);
    const log = workbookRequests(system).slice(writesBefore);
    expect(log.every((entry) => entry.operation !== "writeRange" && entry.operation !== "createWorkbookFile"), "no write was made for the other user").toBe(true);
  });

  it("nfr_int_13 a tampered SRIHAbout filter is a 400 and nothing is written", async () => {
    resetExports(system);
    const workbooks = system.notesWorkbooks.workbooks;
    const rows = [["list", "stakeholders"], ["filters", JSON.stringify({ workEmail: "x@gov-sim.example" })], ["sort", ""], ["exportedAt", new Date().toISOString()]];
    workbooks.mock.placeTable(workbooks.runId, first().userId, workbookPathOf("stakeholders"), { sheet: "About", name: "SRIHAbout", columns: ["item", "value"], rows });
    const before = JSON.stringify(tableOf(system, first().userId, "stakeholders", "SRIHAbout"));
    const reply = await refreshList(system, first().userId, { listId: "stakeholders", confirmReplace: true });
    expect(reply.status, reply.text).toBe(400);
    expect(JSON.stringify(tableOf(system, first().userId, "stakeholders", "SRIHAbout"))).toBe(before);
    expect(workbookRequests(system).some((entry) => entry.operation === "writeRange")).toBe(false);
    // A sort naming a column the list does not have is refused the same way, and an About for another list is too.
    for (const bad of [[["list", "stakeholders"], ["filters", "{}"], ["sort", "nope"]], [["list", "risks"], ["filters", "{}"], ["sort", ""]], [["list", "stakeholders"], ["filters", "not json"], ["sort", ""]]]) {
      workbooks.mock.placeTable(workbooks.runId, first().userId, workbookPathOf("stakeholders"), { sheet: "About", name: "SRIHAbout", columns: ["item", "value"], rows: bad });
      expect((await refreshList(system, first().userId, { listId: "stakeholders", confirmReplace: true })).status).toBe(400);
    }
  });

  it("fr_033 a refresh of someone else's workbook cannot be asked for: a path or a user in the body is refused", async () => {
    resetExports(system);
    await exportList(system, first().userId, { listId: "stakeholders" });
    for (const extra of [{ path: "SRIH exports/stakeholders.xlsx" }, { userId: second().userId }, { workbookPath: "../x.xlsx" }]) {
      expect((await refreshList(system, second().userId, { listId: "stakeholders", confirmReplace: true, ...extra })).status).toBe(400);
    }
  });

  it("us4_s8 the hub has no job, schedule or stored token for exports", async () => {
    // The background service's jobs are the files of its `jobs` folder: none of them is an export or a workbook refresh.
    const jobs = readdirSync("services/background/src/jobs");
    expect(jobs.length).toBeGreaterThan(0);
    expect(jobs.filter((name) => /export|workbook|refresh/i.test(name))).toEqual([]);
    for (const name of jobs) expect(readFileSync(`services/background/src/jobs/${name}`, "utf8")).not.toMatch(/exportListToExcel|refreshListWorkbook|SRIHList/);
    const sources = ["services/bff/src/exports/export-step.ts", "services/bff/src/exports/routes.ts", "services/bff/src/exports/workbooks-gateway.ts"].map((file) => readFileSync(file, "utf8"));
    for (const text of sources) expect(text).not.toMatch(/setInterval|setTimeout\(|cron|schedule|refreshToken|localStorage/i);
  });
});
