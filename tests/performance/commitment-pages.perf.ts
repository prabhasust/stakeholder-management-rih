// F-021 T083 (TS-36; NFR-001, NFR-PERF-01, NFR-PERF-02, NFR-PERF-03): quick speed checks of the commitment screens on the started
// system, simulated mode, Local pack. `npm run test:perf:commitments`. **Under waiver WVR-PERF-01**: a few loads and searches only;
// the 95th percentile over many loads is the end-to-end pass's (the hand-off is in implementation-notes.md, T107). Nothing here
// claims the 95th percentile. Also: the store calls of each door stay within the budgets of nfr-verification-plan.md, counted in
// the records mock's request log by request id on a second system started in this process. Figures:
// test-results/commitment-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { startSystem } from "../helpers/started-system";
import { commitmentDoors, laidCommitment } from "../support/commitment-doors";
import { users } from "../support/commitment-writes";
import { sweepProfilePath } from "../support/register-doors";
import { moveTo, webMode } from "../e2e/framework-support";
import { openAs } from "../e2e/commitment-support";

const RUNS = 3;
const BUDGET = { pageLoadMs: 3000, searchMs: 5000 };
/** The plan's budgets (nfr-verification-plan.md): list and board 14 (34 with `role`), page 16, summary 8, removed 4. */
const STORE_CALLS = { list: 14, listWithRole: 34, board: 14, boardWithRole: 34, page: 16, summary: 8, removed: 4 };

test.skip(webMode() !== "simulated", "The commitment screens are measured in the simulated build only.");

const results: Record<string, unknown> = { waiver: "WVR-PERF-01", budget: BUDGET, runs: RUNS };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/commitment-performance.json", `${JSON.stringify(results, null, 2)}\n`);
});

/** Moves to an address `RUNS` times, from Home each time, and times each until `shown` is visible. */
async function loads(page: Page, path: string, shown: string): Promise<number[]> {
  const times: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    await moveTo(page, "/");
    const started = Date.now();
    await moveTo(page, path);
    await expect(page.getByTestId(shown).first()).toBeVisible();
    times.push(Date.now() - started);
  }
  return times;
}

const slowest = (times: number[]) => Math.max(...times);

test("nfr_001 the list, the board and a page show within 3 s, and a search within 5 s", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments");
  const list = await loads(page, "/my-commitments", "commitment-table");
  const record = await loads(page, `/my-commitments/${laidCommitment("COM-DUE-P8").id}`, "commitment-page");

  // The board is the list's other view, kept for the session, so it is chosen with the toggle once the list is open.
  await moveTo(page, "/my-commitments");
  const board: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    await page.getByRole("button", { name: "Table", exact: true }).click();
    const started = Date.now();
    await page.getByRole("button", { name: "Board", exact: true }).click();
    await expect(page.getByTestId("board-card").first()).toBeVisible();
    board.push(Date.now() - started);
  }

  const searches: number[] = [];
  await page.getByRole("button", { name: "Table", exact: true }).click();
  const box = page.getByRole("searchbox", { name: "Search commitment titles" });
  for (const word of ["Synthetic", "commitment", "update"]) {
    const reply = page.waitForResponse((response) => response.url().includes(`q=${word}`));
    const started = Date.now();
    await box.fill(word);
    await reply;
    searches.push(Date.now() - started);
  }

  Object.assign(results, { listMs: list, boardMs: board, pageMs: record, searchMs: searches });
  for (const times of [list, board, record]) expect(slowest(times)).toBeLessThanOrEqual(BUDGET.pageLoadMs);
  expect(slowest(searches)).toBeLessThanOrEqual(BUDGET.searchMs);
});

test("nfr_001 the measure can fail: a reply held back longer than the budget is over it", async ({ page }) => {
  await openAs(page, "lead", "/");
  await page.route(/\/api\/v1\/commitments(\?.*)?$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, BUDGET.pageLoadMs + 500));
    await route.continue();
  });
  const [time] = await loads(page, "/my-commitments", "commitment-table");
  expect(time).toBeGreaterThan(BUDGET.pageLoadMs);
});

test("nfr_perf_02 the store calls of each read door stay within the plan's budgets", async () => {
  const system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined });
  try {
    const token = await system.tokenFor(users().lead);
    const callsOf = (requestId: string) => system.records.requestLog().filter((entry) => entry.requestIdentifier === requestId).length;
    const roleId = Object.values(JSON.parse(JSON.stringify((await import("../support/commitment-doors.js")).commitmentLayout().roleIds)) as Record<string, string>)[0];
    const doors = {
      list: await commitmentDoors.list(system, token, { status: "all" }),
      listWithRole: await commitmentDoors.list(system, token, { status: "all", role: roleId }),
      board: await commitmentDoors.board(system, token),
      // T120: the board with the role filter has the same budget as the list with it (34).
      boardWithRole: await commitmentDoors.board(system, token, { role: roleId }),
      page: await commitmentDoors.get(system, token, laidCommitment("COM-DUE-P8").id),
      summary: await commitmentDoors.summary(system, token),
      removed: await commitmentDoors.removed(system, token),
    };
    const counted: Record<string, number> = {};
    for (const [name, reply] of Object.entries(doors)) {
      expect(reply.status, `${name}: ${reply.text}`).toBe(200);
      counted[name] = callsOf(reply.requestId);
      expect(counted[name], name).toBeGreaterThan(0);
      expect(counted[name], name).toBeLessThanOrEqual(STORE_CALLS[name as keyof typeof STORE_CALLS]);
    }
    Object.assign(results, { storeCalls: counted, storeCallBudgets: STORE_CALLS });
  } finally {
    await system.stop();
  }
});
