// F-021 T056 (TS-19, TS-12; FR-017, FR-010, FS-COM-05, NFR-DAT-10): the commitments list, through the started system.
// - For each seeded user and each filter in the answer key, the rows come in the key's order: the "Overdue" group, then
//   "Due soon", then the rest by due date; `total` and `groupTotals` are the key's.
// - T+7 is in "Due soon" and T+8 is not. The default view holds Open and In progress; `status=all` adds Done and Cancelled.
// - A word found only in a description matches nothing. Due dates filter on the Canberra date.
// - The Local pack is read whole, so `complete` is true. A bad parameter is a 400 that names it.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentContractErrors, commitmentDoors, laidCommitment } from "../support/commitment-doors";
import { caseIdOf, keyedLists, listEverything, namedRows, offsetOf, otherRows, parametersOf, type ListedRow } from "../support/commitment-lists";
import { dateInDays, newCommitmentBody, users } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const named = (rows: ListedRow[]) => rows.map(caseIdOf);

describe("T056 the commitments list (FR-017)", () => {
  it("fr_017 every list in the key is the same ids in the same order, with the key's totals", async () => {
    const findings: string[] = [];
    const lists = keyedLists();
    expect(lists.length).toBeGreaterThan(20);
    // The contract's keyword is "every word appears in the title" (R-10); the key's keyword is the first 12 characters of a
    // title as one phrase. A phrase's words are found in more titles than the phrase is, so for a keyword list the rows
    // expected are the key's own unfiltered list of that user, kept where every word is in the title. The key's rows must be among them.
    const wordsAreIn = (caseId: string, keyword: string) => keyword.toLowerCase().split(/\s+/).every((word) => laidCommitment(caseId).title.toLowerCase().includes(word));
    const baseListOf = (user: string) => lists.find((candidate) => candidate.user === user && JSON.stringify(candidate.filter) === "{}")!;
    for (const list of lists) {
      const token = await system.tokenFor(list.user);
      const { rows, first } = await listEverything(system, token, parametersOf(list.filter));
      const label = `${list.user.slice(-6)} ${JSON.stringify(list.filter)}`;
      const keyword = list.filter.q;
      const wanted = keyword === undefined ? list.rows : baseListOf(list.user).rows.filter((row) => wordsAreIn(row.caseId, keyword));
      for (const row of list.rows) if (!wanted.some((one) => one.caseId === row.caseId)) findings.push(`${label}: the key's ${row.caseId} is not among the rows expected`);
      // The key names the plan's own commitments; the earlier features' commitments in the store are counted apart.
      const own = namedRows(rows);
      const others = otherRows(rows);
      if (JSON.stringify(named(own)) !== JSON.stringify(wanted.map((row) => row.caseId))) findings.push(`${label}: got ${named(own).join(",")}; expected ${wanted.map((row) => row.caseId).join(",")}`);
      if (first.total !== wanted.length + others.length) findings.push(`${label}: total ${first.total}, expected ${wanted.length} and ${others.length} others are listed`);
      const groups = { overdue: wanted.filter((row) => row.pinnedGroup === "overdue").length, dueSoon: wanted.filter((row) => row.pinnedGroup === "due-soon").length };
      const otherGroups = { overdue: others.filter((row) => row.pinnedGroup === "overdue").length, dueSoon: others.filter((row) => row.pinnedGroup === "due-soon").length };
      const wantedGroups = { overdue: groups.overdue + otherGroups.overdue, dueSoon: groups.dueSoon + otherGroups.dueSoon };
      if (JSON.stringify(first.groupTotals) !== JSON.stringify(wantedGroups)) findings.push(`${label}: groupTotals ${JSON.stringify(first.groupTotals)}, expected ${JSON.stringify(wantedGroups)}`);
      if (JSON.stringify(own.map((row) => row.pinnedGroup)) !== JSON.stringify(wanted.map((row) => row.pinnedGroup))) findings.push(`${label}: pinned groups differ`);
      if (!first.complete) findings.push(`${label}: complete is false in the Local pack`);
      // Whatever else is listed holds its place: the pinned groups come before every other row.
      const order = rows.map((row) => row.pinnedGroup ?? "rest");
      if (JSON.stringify(order) !== JSON.stringify([...order].sort((a, b) => ["overdue", "due-soon", "rest"].indexOf(a) - ["overdue", "due-soon", "rest"].indexOf(b)))) findings.push(`${label}: a pinned group is not first`);
    }
    expect(findings).toEqual([]);
  }, 300_000);

  it("fr_017 a page is the contract's CommitmentPage and a row carries only what the contract names", async () => {
    const reply = await commitmentDoors.list(system, await system.tokenFor(users().lead));
    expect(reply.status, reply.text).toBe(200);
    expect(commitmentContractErrors("CommitmentPage", reply.body)).toEqual([]);
    expect(reply.headers["cache-control"]).toMatch(/no-store/);
  });

  it("fr_017 T+7 is in Due soon and T+8 is not (the week at T)", async () => {
    const token = await system.tokenFor(users().lead);
    const { rows } = await listEverything(system, token, { status: "all" });
    const byCase = new Map(rows.map((row) => [caseIdOf(row), row]));
    expect(byCase.get("COM-DUE-P7")?.dueState).toBe("due-soon");
    expect(byCase.get("COM-DUE-P7")?.pinnedGroup).toBe("due-soon");
    expect(byCase.get("COM-DUE-P8")?.dueState).toBe("none");
    expect(byCase.get("COM-DUE-P8")?.pinnedGroup).toBeNull();
    expect(byCase.get("COM-DUE-0")?.dueState).toBe("due-soon");
    expect(byCase.get("COM-OVD-1")?.dueState).toBe("overdue");
  });

  it("fr_010 the default view holds Open and In progress only; status=all adds Done and Cancelled", async () => {
    const token = await system.tokenFor(users().lead);
    const open = await listEverything(system, token);
    expect(new Set(open.rows.map((row) => row.status))).toEqual(new Set(["open", "in-progress"]));
    const all = await listEverything(system, token, { status: "all" });
    const kinds = new Set(all.rows.map((row) => row.status));
    expect(kinds.has("done")).toBe(true);
    expect(kinds.has("cancelled")).toBe(true);
    expect(all.rows.length).toBeGreaterThan(open.rows.length);
    const closed = await listEverything(system, token, { status: "closed" });
    expect(new Set(closed.rows.map((row) => row.status))).toEqual(new Set(["done", "cancelled"]));
    expect(closed.rows.length + open.rows.length).toBe(all.rows.length);
  });

  it("fr_017 one status names only its own commitments", async () => {
    const token = await system.tokenFor(users().lead);
    for (const status of ["in-progress", "done", "cancelled"]) {
      const { rows } = await listEverything(system, token, { status });
      expect(rows.length, status).toBeGreaterThan(0);
      expect(new Set(rows.map((row) => row.status)), status).toEqual(new Set([status]));
    }
  });

  it("fr_017 dueFrom and dueTo keep the commitments due on those days or between", async () => {
    const token = await system.tokenFor(users().lead);
    const everything = await listEverything(system, token, { status: "all" });
    const from = dateInDays(-1);
    const to = dateInDays(7);
    const between = await listEverything(system, token, { status: "all", dueFrom: from, dueTo: to });
    const expected = everything.rows.filter((row) => row.dueDate >= from && row.dueDate <= to);
    expect(named(between.rows).sort()).toEqual(named(expected).sort());
    expect(between.rows.length).toBeGreaterThan(0);
    expect(namedRows(between.rows).map((row) => offsetOf(caseIdOf(row)))).toSatisfy((offsets: number[]) => offsets.every((offset) => offset >= -1 && offset <= 7));
    const onOrAfter = await listEverything(system, token, { status: "all", dueFrom: to });
    expect(onOrAfter.rows.every((row) => row.dueDate >= to)).toBe(true);
  });

  it("fr_017 an owner who owns nothing the user may open, or a hub user that does not exist, gives an empty page and the same status", async () => {
    const token = await system.tokenFor(users().lead);
    const stranger = await commitmentDoors.list(system, token, { owner: "3e5b7c40-0000-4000-8000-00000000dead" });
    expect(stranger.status).toBe(200);
    expect((stranger.body as { rows: unknown[]; total: number }).rows).toEqual([]);
    expect((stranger.body as { total: number }).total).toBe(0);
  });

  it("fr_017 a word found only in a description matches nothing; a word of the title matches", async () => {
    const token = await system.tokenFor(users().lead);
    const created = await commitmentDoors.change(system, token, "POST", "", newCommitmentBody({ title: "Plumbing reply", description: "mentions zebrafruit only here" }));
    expect(created.status, created.text).toBe(201);
    expect((await listEverything(system, token, { q: "zebrafruit" })).rows).toEqual([]);
    const byTitle = await listEverything(system, token, { q: "PLUMBING reply" });
    expect(byTitle.rows.map((row) => row.title)).toEqual(["Plumbing reply"]);
    expect((await listEverything(system, token, { q: "reply plumbing" })).rows).toHaveLength(1);
  });

  it("fr_017 a parameter outside the contract is a 400 that names it", async () => {
    const token = await system.tokenFor(users().lead);
    const cases: Array<[string, Record<string, string>]> = [
      ["status", { status: "finished" }], ["dueState", { dueState: "late" }], ["madeBy", { madeBy: "nobody" }], ["owner", { owner: "not-an-id" }],
      ["role", { role: "x" }], ["dueFrom", { dueFrom: "2026-02-30" }], ["column", { column: "later" }], ["sort", { sort: "size" }],
      ["q", { q: "a" }], ["pageSize", { pageSize: "0" }], ["cursor", { cursor: "not-a-cursor" }],
    ];
    for (const [name, parameters] of cases) {
      const reply = await commitmentDoors.list(system, token, parameters);
      expect(reply.status, name).toBe(400);
      expect(JSON.stringify(reply.body), name).toContain(name);
    }
    const reversed = await commitmentDoors.list(system, token, { dueFrom: dateInDays(5), dueTo: dateInDays(1) });
    expect(reversed.status).toBe(400);
    expect(JSON.stringify(reversed.body)).toContain("dueTo");
    const unknown = await commitmentDoors.list(system, token, { colour: "red" });
    expect(unknown.status).toBe(400);
  });

  it("fr_017 sort=title orders the rest by title after the two pinned groups", async () => {
    const token = await system.tokenFor(users().lead);
    const { rows } = await listEverything(system, token, { sort: "title" });
    const rest = rows.filter((row) => row.pinnedGroup === null).map((row) => row.title);
    expect(rest).toEqual([...rest].sort((first, second) => first.localeCompare(second)));
    expect(rows.map((row) => row.pinnedGroup ?? "rest").join(",")).toMatch(/^(overdue,)*(due-soon,)*(rest,?)*$/);
  });

  it("fr_017 a page of two follows the cursor to the same rows, and a cursor is bound to its filters", async () => {
    const token = await system.tokenFor(users().lead);
    const whole = await listEverything(system, token, { status: "all" });
    const small = await commitmentDoors.list(system, token, { status: "all", pageSize: 2 });
    expect(small.status).toBe(200);
    const page = small.body as unknown as { rows: ListedRow[]; nextCursor?: string; total: number; pageSize: number };
    expect(page.rows).toHaveLength(2);
    expect(page.pageSize).toBe(2);
    expect(page.total).toBe(whole.rows.length);
    expect(page.nextCursor).toBeDefined();
    const second = await commitmentDoors.list(system, token, { status: "all", pageSize: 2, cursor: page.nextCursor });
    expect((second.body as unknown as { rows: ListedRow[] }).rows.map((row) => row.id)).toEqual(whole.rows.slice(2, 4).map((row) => row.id));
    const other = await commitmentDoors.list(system, token, { status: "open", pageSize: 2, cursor: page.nextCursor });
    expect(other.status).toBe(400);
  });
});
