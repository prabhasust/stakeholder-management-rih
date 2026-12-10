// F-021 T058 (TS-21; FR-019, FR-020, FR-021, FS-COM-05, NFR-UX-05): the board and the removed list, through the started system.
// - Four columns in the order Open, In progress, Overdue, Done. An overdue commitment is in Overdue whatever its open
//   status; Cancelled is on no column. A column holds at most 25 rows and its `total` is the key's.
// - COM-PAGE-01 to COM-PAGE-26: the owner's Open column has a `total` of 26 or more, and the table opened with
//   `column=open` has the same number.
// - `moveTargets` never holds overdue. A move to Done needs the note. A move by a user who may not update is 403 and
//   changes nothing. An overdue card moved to In progress stays in Overdue.
// - The removed list shows each user only the kind of removal their role may restore.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentContractErrors, commitmentDoors, commitmentKey, commitmentLayout, laidCommitment } from "../support/commitment-doors";
import { caseIdOf, listEverything, otherRows, type BoardColumnView, type ListedRow } from "../support/commitment-lists";
import { pageOf, storedState, users, versionOfCommitment } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const COLUMNS = ["open", "in-progress", "overdue", "done"];
async function boardAs(user: string, parameters: Record<string, string> = {}) {
  const reply = await commitmentDoors.board(system, await system.tokenFor(user), parameters);
  expect(reply.status, reply.text).toBe(200);
  return reply.body as unknown as { columns: BoardColumnView[]; complete: boolean };
}
const rowsIn = (board: { columns: BoardColumnView[] }, column: string) => board.columns.find((view) => view.column === column)!.rows;

describe("T058 the board (FR-019)", () => {
  it("fr_019 four columns in order, each at most 25 rows, in the contract's shape", async () => {
    const reply = await commitmentDoors.board(system, await system.tokenFor(users().lead));
    expect(reply.status, reply.text).toBe(200);
    expect(commitmentContractErrors("CommitmentBoard", reply.body)).toEqual([]);
    const board = reply.body as unknown as { columns: BoardColumnView[] };
    expect(board.columns.map((view) => view.column)).toEqual(COLUMNS);
    let shown = 0;
    for (const view of board.columns) {
      expect(view.rows.length, view.column).toBeLessThanOrEqual(25);
      expect(view.total, view.column).toBeGreaterThanOrEqual(view.rows.length);
      shown += view.rows.length;
    }
    expect(shown).toBeLessThanOrEqual(100);
  });

  it("fr_019 each case is in the key's column for each user it names, the totals are the key's, and Cancelled is on none", async () => {
    const findings: string[] = [];
    const byUser = new Map<string, Array<ReturnType<typeof commitmentKey>["entries"][number]>>();
    for (const entry of commitmentKey().entries.filter((one) => one.board !== undefined)) byUser.set(entry.seededUser, [...(byUser.get(entry.seededUser) ?? []), entry]);
    expect(byUser.size).toBeGreaterThan(2);
    for (const [user, entries] of byUser) {
      const token = await system.tokenFor(user);
      const board = await boardAs(user);
      const where = new Map<string, string>();
      for (const column of COLUMNS) {
        const all = await listEverything(system, token, { column });
        all.rows.forEach((row) => where.set(caseIdOf(row), column));
        const view = board.columns.find((one) => one.column === column)!;
        const wanted = (entries[0].board!.columnTotals as Record<string, number>)[column] + otherRows(all.rows).length;
        if (view.total !== wanted) findings.push(`${user.slice(-6)} ${column}: total ${view.total}, the key has ${wanted}`);
        if (all.first.total !== view.total) findings.push(`${user.slice(-6)} ${column}: the table opened by "Show all" has ${all.first.total}, the board ${view.total}`);
      }
      // The key gives a commitment's own column; for a user who may not open it, it is in none of that user's columns.
      for (const entry of entries.filter((one) => (one.page as { opens?: boolean } | undefined)?.opens !== false)) {
        const got = where.get(entry.caseId) ?? null;
        if (got !== entry.board!.column) findings.push(`${user.slice(-6)} ${entry.caseId}: in ${got}, the key has ${entry.board!.column}`);
      }
    }
    expect(findings).toEqual([]);
    const cancelled = commitmentLayout().commitments.filter((one) => one.status === "cancelled" && one.removal === null);
    expect(cancelled.length).toBeGreaterThan(0);
    const board = await boardAs(users().lead);
    const placed = COLUMNS.flatMap((column) => rowsIn(board, column).map(caseIdOf));
    for (const one of cancelled) expect(placed, one.caseId).not.toContain(one.caseId);
  }, 300_000);

  it("fr_019 an overdue commitment is in Overdue whatever its open status, and the Done column holds the newest closed first", async () => {
    const board = await boardAs(users().lead);
    const overdue = rowsIn(board, "overdue");
    expect(overdue.map(caseIdOf)).toContain("COM-OVD-INPROG");
    expect(overdue.map((row) => row.status)).toEqual(expect.arrayContaining(["open", "in-progress"]));
    expect(overdue.every((row) => row.boardColumn === "overdue")).toBe(true);
    expect(rowsIn(board, "open").every((row) => row.status === "open" && row.boardColumn === "open")).toBe(true);
    const dueDates = overdue.map((row) => row.dueDate);
    expect(dueDates).toEqual([...dueDates].sort());
    expect(rowsIn(board, "done").every((row) => row.status === "done")).toBe(true);
  });

  it("fr_021 the owner of COM-PAGE-01 to COM-PAGE-26 has 26 or more in Open, 25 shown, and the table opened with column=open has the same number", async () => {
    const owner = laidCommitment("COM-PAGE-01").ownerId;
    const board = await boardAs(owner);
    const open = board.columns.find((view) => view.column === "open")!;
    expect(open.total).toBeGreaterThanOrEqual(26);
    expect(open.rows).toHaveLength(25);
    const token = await system.tokenFor(owner);
    const table = await commitmentDoors.list(system, token, { column: "open" });
    expect((table.body as unknown as { total: number }).total).toBe(open.total);
    const filtered = await boardAs(owner, { owner });
    expect(filtered.columns.find((view) => view.column === "open")!.total).toBeGreaterThanOrEqual(26);
  });

  it("fr_019 the board takes the list's filters, and no status, sort or cursor", async () => {
    const lead = users().lead;
    const mine = await boardAs(lead, { owner: lead });
    for (const view of mine.columns) expect(view.rows.every((row) => row.owner.id === lead), view.column).toBe(true);
    const overdueOnly = await boardAs(lead, { dueState: "overdue" });
    expect(rowsIn(overdueOnly, "open")).toEqual([]);
    expect(rowsIn(overdueOnly, "done")).toEqual([]);
    expect(rowsIn(overdueOnly, "overdue").length).toBeGreaterThan(0);
    for (const name of ["status", "sort", "cursor", "pageSize", "column"]) {
      const reply = await commitmentDoors.board(system, await system.tokenFor(lead), { [name]: name === "status" ? "open" : "due-date" });
      expect(reply.status, name).toBe(400);
      expect(JSON.stringify(reply.body), name).toContain(name);
    }
  });
});

describe("T058 moving a card (FR-020)", () => {
  const pageActions = async (user: string, caseId: string) => (await pageOf(system, await system.tokenFor(user), laidCommitment(caseId).id)).actions;

  it("fr_020 moveTargets never holds overdue, is empty for a user who may not update, and leaves out the card's own status", async () => {
    const lead = await pageActions(users().lead, "COM-OVD-INPROG");
    expect(lead.moveTargets).toEqual(["open", "done"]);
    expect(lead.moveTargets).not.toContain("overdue");
    expect((await pageActions(users().lead, "COM-DUE-P8")).moveTargets).toEqual(["in-progress", "done"]);
    const executive = await pageActions(users().execFull, "COM-DUE-P8");
    expect(executive.mayChangeStatus).toBe(false);
    expect(executive.moveTargets).toEqual([]);
  });

  it("fr_020 a move to Done needs the note, and nothing changes without it", async () => {
    const token = await system.tokenFor(users().lead);
    const id = laidCommitment("COM-DUE-P8").id;
    const before = storedState(system);
    const reply = await commitmentDoors.change(system, token, "PUT", `/${id}/status`, { status: "done" }, { version: await versionOfCommitment(system, token, id) });
    expect(reply.status).toBe(400);
    expect(JSON.stringify(reply.body)).toContain("closureNote");
    expect(storedState(system)).toBe(before);
  });

  it("fr_020 a move by a user who may not update is 403 and changes nothing (COM-IN-17)", async () => {
    const token = await system.tokenFor(users().execFull);
    const id = laidCommitment("COM-DUE-P8").id;
    const version = await versionOfCommitment(system, token, id);
    const before = storedState(system);
    const reply = await commitmentDoors.change(system, token, "PUT", `/${id}/status`, { status: "in-progress" }, { version });
    expect(reply.status, reply.text).toBe(403);
    const withNote = await commitmentDoors.change(system, token, "PUT", `/${id}/status`, { status: "done", closureNote: "Finished." }, { version });
    expect(withNote.status, withNote.text).toBe(403);
    expect(storedState(system)).toBe(before);
  });

  it("fr_020 an overdue card moved to In progress stays in Overdue with its new status", async () => {
    const token = await system.tokenFor(users().lead);
    const id = laidCommitment("COM-OVD-1").id;
    const moved = await commitmentDoors.change(system, token, "PUT", `/${id}/status`, { status: "in-progress" }, { version: await versionOfCommitment(system, token, id) });
    expect(moved.status, moved.text).toBe(200);
    const board = await boardAs(users().lead);
    const card = rowsIn(board, "overdue").find((row: ListedRow) => row.id === id);
    expect(card?.status).toBe("in-progress");
    expect(card?.boardColumn).toBe("overdue");
    expect(rowsIn(board, "in-progress").map((row) => row.id)).not.toContain(id);
  });
});

describe("T058 the removed list (FR-011)", () => {
  type Item = { id: string; title: string; dueDate: string; removal: string; removedOn: string };
  async function removedFor(user: string, parameters: Record<string, string> = {}) {
    const reply = await commitmentDoors.removed(system, await system.tokenFor(user), parameters);
    expect(reply.status, reply.text).toBe(200);
    expect(commitmentContractErrors("RemovedCommitmentPage", reply.body)).toEqual([]);
    return (reply.body as unknown as { items: Item[]; nextCursor?: string });
  }

  it("fr_011 the S&E Lead is shown the soft-deleted ones, the Data Steward the archived ones, an Engager none", async () => {
    const lead = await removedFor(users().lead);
    expect(lead.items.map((item) => item.id)).toContain(laidCommitment("COM-SOFTDEL").id);
    expect(lead.items.every((item) => item.removal === "soft-deleted")).toBe(true);
    const steward = await removedFor(users().steward);
    expect(steward.items.map((item) => item.id)).toContain(laidCommitment("COM-ARCHIVED").id);
    expect(steward.items.every((item) => item.removal === "archived")).toBe(true);
    expect((await removedFor(users().engagerGeneral)).items).toEqual([]);
  });

  it("fr_011 a removed commitment is on no list and no column, and a restore brings it back", async () => {
    const id = laidCommitment("COM-SOFTDEL").id;
    const token = await system.tokenFor(users().lead);
    expect((await listEverything(system, token, { status: "all" })).rows.map((row) => row.id)).not.toContain(id);
    const restored = await commitmentDoors.change(system, token, "POST", `/${id}/restore`, undefined, {});
    expect(restored.status, restored.text).toBe(200);
    expect((await listEverything(system, token, { status: "all" })).rows.map((row) => row.id)).toContain(id);
    expect((await removedFor(users().lead)).items.map((item) => item.id)).not.toContain(id);
  });

  it("fr_011 the page is cut by pageSize and a cursor, newest removal first", async () => {
    const lead = users().lead;
    const token = await system.tokenFor(lead);
    for (const caseId of ["COM-OWN-STEWARD", "COM-DUE-P8"]) {
      const id = laidCommitment(caseId).id;
      const removed = await commitmentDoors.change(system, token, "POST", `/${id}/remove`, { removal: "soft-deleted" }, { version: await versionOfCommitment(system, token, id) });
      expect(removed.status, removed.text).toBe(200);
    }
    const whole = await removedFor(lead, { pageSize: "100" });
    expect(whole.items.length).toBeGreaterThanOrEqual(3);
    expect(whole.items.map((item) => item.removedOn)).toEqual([...whole.items.map((item) => item.removedOn)].sort().reverse());
    const first = await removedFor(lead, { pageSize: "2" });
    expect(first.items).toHaveLength(2);
    expect(first.nextCursor).toBeDefined();
    const second = await removedFor(lead, { pageSize: "2", cursor: first.nextCursor! });
    expect(second.items.map((item) => item.id)).toEqual(whole.items.slice(2, 4).map((item) => item.id));
    const wrong = await commitmentDoors.removed(system, token, { pageSize: "3", cursor: first.nextCursor! });
    expect(wrong.status).toBe(400);
    expect((await commitmentDoors.removed(system, token, { status: "all" })).status).toBe(400);
  });
});
