// F-026 T044 (TS-09; FR-007, FR-009, FR-014, F-021 FR-021, FS-ACV-02, SC-003): the board against the answer key.
// - For each board view of the key, for each tester: the four columns in order, each column's card ids (at most 25)
//   and its total equal the key, and so does `droppedFilters`.
// - Under the default (`all-open`) the Closed column is empty with total 0; under `all` it is filled.
// - A cancelled commitment is on no column.
// - Each `arrange=column&column=<c>` list view of the key holds that column's items in board order, over every page.
// - "Show all <n> in the table" opens exactly n rows: for every status, each column's total equals the number of rows of
//   `arrange=column&column=<c>` with the same status, read live (data-model section 5).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { validateAccountabilityReply } from "../helpers/accountability-reply-validator";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { allListRows, callDoor, caseItemId, queryOf, testerId, viewsOf } from "../support/accountability-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface ColumnReply { column: string; rows: Array<{ id: string }>; total: number }
interface KeyColumn { column: string; rows: string[]; total: number }

const COLUMNS = ["open", "in-progress", "overdue", "closed"];
const STATUSES = ["all-open", "open", "in-progress", "overdue", "due-soon", "closed", "all"];
const BOARD_CARD_LIMIT = 25;

async function boardOf(tester: Parameters<typeof testerId>[0], parameters: Record<string, string>) {
  const reply = await callDoor(system, await system.tokenFor(testerId(tester)), "getAccountabilityBoard", parameters);
  expect(reply.status, reply.text).toBe(200);
  return reply.body.columns as ColumnReply[];
}

describe("TS-09 the board equals the answer key (FR-007, FR-009)", () => {
  it("sc_003 every board view of the key, for every tester", async () => {
    const findings: string[] = [];
    let checked = 0;
    for (const view of viewsOf("getAccountabilityBoard")) {
      const reply = await callDoor(system, await system.tokenFor(testerId(view.tester)), "getAccountabilityBoard", queryOf(view));
      checked += 1;
      if (reply.status !== view.expected.httpStatus) { findings.push(`${view.viewId}: ${reply.status}, key ${String(view.expected.httpStatus)}`); continue; }
      const problems = validateAccountabilityReply("board", reply.status, reply.body);
      if (problems.length > 0) findings.push(`${view.viewId}: ${problems.join("; ")}`);
      if (reply.status !== 200) continue;
      const columns = reply.body.columns as ColumnReply[];
      const expected = view.expected.columns as KeyColumn[];
      if (JSON.stringify(columns.map((column) => column.column)) !== JSON.stringify(COLUMNS)) findings.push(`${view.viewId}: column order`);
      for (const [index, column] of columns.entries()) {
        if (JSON.stringify(column.rows.map((row) => row.id)) !== JSON.stringify(expected[index]?.rows)) findings.push(`${view.viewId}: ${column.column} cards differ from the key`);
        if (column.total !== expected[index]?.total) findings.push(`${view.viewId}: ${column.column} total ${column.total}, key ${String(expected[index]?.total)}`);
        if (column.rows.length > BOARD_CARD_LIMIT) findings.push(`${view.viewId}: ${column.column} has more than 25 cards`);
      }
      if (reply.body.droppedFilters !== view.expected.droppedFilters) findings.push(`${view.viewId}: dropped ${reply.body.droppedFilters}`);
    }
    expect(findings).toEqual([]);
    expect(checked).toBeGreaterThan(40);
  }, 600_000);

  it("fr_009 the Closed column is empty under the default and filled under all; a cancelled commitment is on no column", async () => {
    const byDefault = await boardOf("engagerGeneral", {});
    const closed = byDefault.find((column) => column.column === "closed")!;
    expect([closed.rows.length, closed.total]).toEqual([0, 0]);
    const everything = await boardOf("engagerGeneral", { status: "all" });
    expect(everything.find((column) => column.column === "closed")!.total).toBeGreaterThan(0);
    const cards = everything.flatMap((column) => column.rows.map((row) => row.id));
    expect(cards).not.toContain(caseItemId("ACV-COM-CANC"));
    expect(cards).toContain(caseItemId("ACV-COM-DONE"));
  }, 120_000);

  it("fr_009 a column over 25 shows 25 cards and the whole total", async () => {
    const open = (await boardOf("engagerGeneral", {})).find((column) => column.column === "open")!;
    expect(open.rows).toHaveLength(BOARD_CARD_LIMIT);
    expect(open.total).toBeGreaterThan(BOARD_CARD_LIMIT);
  }, 120_000);
});

describe("TS-09 the board table by column (FR-009)", () => {
  it("fr_009 each column view of the key holds that column's items in board order", async () => {
    const findings: string[] = [];
    for (const view of viewsOf("listAccountabilityItems", undefined, (one) => one.query.arrange === "column")) {
      const token = await system.tokenFor(testerId(view.tester));
      const { replies, rowIds } = await allListRows(system, token, queryOf(view));
      if (replies[0].status !== view.expected.httpStatus) { findings.push(`${view.viewId}: ${replies[0].status}`); continue; }
      if (replies[0].status !== 200) continue;
      if (JSON.stringify(rowIds) !== JSON.stringify(view.expected.rows)) findings.push(`${view.viewId}: rows differ from the key`);
      if (replies[0].body.total !== view.expected.total) findings.push(`${view.viewId}: total ${replies[0].body.total}`);
    }
    expect(findings).toEqual([]);
  }, 600_000);

  it("sc_003 under every status, each column total equals the rows its table link opens", async () => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    const findings: string[] = [];
    for (const status of STATUSES) {
      for (const column of await boardOf("engagerGeneral", { status })) {
        // Under the default the Closed column is empty and offers no table link (data-model section 5).
        if (status === "all-open" && column.column === "closed") continue;
        const table = await callDoor(system, token, "listAccountabilityItems", { arrange: "column", column: column.column, status });
        if (table.body.total !== column.total) findings.push(`${status} ${column.column}: board ${column.total}, table ${String(table.body.total)}`);
      }
    }
    expect(findings).toEqual([]);
  }, 300_000);
});
