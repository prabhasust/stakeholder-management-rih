// F-035 T076 (TS-27; NFR-001, NFR-PERF-02, SC-008): quick speed checks of the activity screens on the started system, simulated mode,
// Local pack. `npm run test:perf:activity`. **Under waiver WVR-PERF-01**: a few loads only; the 95th percentile over many loads is the
// end-to-end pass's. Nothing here claims the 95th percentile. The store calls of each door are counted in
// `tests/system/activity-budgets.test.ts` (the records mock's request log, by request id), not here. Figures:
// test-results/activity-performance.json.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { feedEntriesByUser } from "../support/activity-doors";
import { moveTo, readerOf, seedRows, signInAsSeeded, webMode } from "../e2e/framework-support";

const RUNS = 3;
const BUDGET = { pageLoadMs: 3000 };

test.skip(webMode() !== "simulated", "The activity screens are measured in the simulated build only.");

const results: Record<string, unknown> = { waiver: "WVR-PERF-01", budget: BUDGET, runs: RUNS };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/activity-performance.json", `${JSON.stringify(results, null, 2)}\n`);
});

/** The user whose key feed is longest: the volume user. */
const volumeUser = (): string => [...feedEntriesByUser()]
  .sort(([, one], [, other]) => (other.expected.feeds?.all?.length ?? 0) - (one.expected.feeds?.all?.length ?? 0))[0][0];

/** An organisation and a user who may open it, from the seed and F-006's access key. */
function anOrganisationAndReader(): { user: string; id: string } {
  for (const row of seedRows("accounts")) {
    const id = String(row.accountid);
    const user = readerOf(id);
    if (user !== undefined) return { user, id };
  }
  throw new Error("No seeded organisation has a reader.");
}

/** Moves to an address `RUNS` times, from Home each time, and times each until `shown` is visible. */
async function loads(page: Page, path: string, shown: (page: Page) => ReturnType<Page["getByTestId"]>): Promise<number[]> {
  const times: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    await moveTo(page, "/");
    const started = Date.now();
    await moveTo(page, path);
    await expect(shown(page).first()).toBeVisible({ timeout: 30_000 });
    times.push(Date.now() - started);
  }
  return times;
}

const feedShown = (page: Page) => page.getByTestId("feed-card");
const slowest = (times: number[]) => Math.max(...times);

test("nfr_001 the feed, the Following list and a record's Activity tab show within 3 s", async ({ page }) => {
  await signInAsSeeded(page, volumeUser());
  const feed = await loads(page, "/feed", feedShown);
  const following = await loads(page, "/feed/following", (current) => current.getByTestId("following-list").or(current.getByTestId("following-empty")));

  const { user, id } = anOrganisationAndReader();
  await signInAsSeeded(page, user);
  const record = await loads(page, `/feed/for/organisations/${id}`, (current) => current.getByTestId("record-activity"));

  Object.assign(results, { feedMs: feed, followingMs: following, recordActivityMs: record });
  for (const times of [feed, following, record]) expect(slowest(times)).toBeLessThanOrEqual(BUDGET.pageLoadMs);
});

test("nfr_001 the measure can fail: a feed reply held back longer than the budget is over it", async ({ page }) => {
  await signInAsSeeded(page, volumeUser());
  await page.route(/\/api\/v1\/activity\/feed(\?.*)?$/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, BUDGET.pageLoadMs + 500));
    await route.continue();
  });
  const [time] = await loads(page, "/feed", feedShown);
  expect(time).toBeGreaterThan(BUDGET.pageLoadMs);
});
