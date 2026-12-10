// F-024 T054 (TS-30; NFR-001, NFR-PERF-02, SC-009): quick speed checks of the Documents tab and the document page on the
// started system, simulated mode, Local pack. `npm run test:perf:documents`. **Under waiver WVR-PERF-01 (DEC-F024-11)**: a
// few loads for one seeded user only; the 95th percentile over many loads is the end-to-end pass's. Nothing here claims
// the 95th percentile. The store-call budgets are counted in `tests/system/document-store-calls.test.ts` (T031).
// Figures: test-results/document-performance.json.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { keyPages, keyTabs, userOf } from "../support/document-doors";
import { moveTo, signInAsSeeded, webMode } from "../e2e/framework-support";

const RUNS = 3;
const BUDGET = { pageLoadMs: 3000 };

test.skip(webMode() !== "simulated", "The document screens are measured in the simulated build only.");

const results: Record<string, unknown> = { waiver: "WVR-PERF-01", budget: BUDGET, runs: RUNS };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/document-performance.json", `${JSON.stringify(results, null, 2)}\n`);
});

/** An interaction the lead may open whose tab lists documents, from the answer key. */
function interactionWithDocuments(): string {
  const entry = keyTabs().find((tab) => tab.persona === "lead" && tab.record.table === "interaction" && tab.expected.status === 200
    && Object.keys(tab.filter).length === 0 && (tab.expected.documentIds?.length ?? 0) > 0);
  if (!entry) throw new Error("The document answer key has no interaction tab with documents for the lead.");
  return `/interactions/${entry.record.recordId}`;
}

/** The page address of a document the lead may open, from the answer key and the records seed. */
function documentTheLeadMayOpen(): string {
  const entry = keyPages().find((page) => page.persona === "lead" && page.expected.status === 200 && page.expected.actions?.includes("open"));
  if (!entry) throw new Error("The document answer key has no page the lead may open.");
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ mockSeedForm: Record<string, unknown> }> };
  const row = seed.records.map((record) => record.mockSeedForm).find((form) => form.srih_documentid === entry.documentId)!;
  return `/documents/${String(row.srih_driveid)}/${String(row.srih_driveitemid)}`;
}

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

test("nfr_001 a Documents tab and a document page show within 3 s", async ({ page }) => {
  await signInAsSeeded(page, userOf("lead"));
  const tab = await loads(page, interactionWithDocuments(), "document-row");
  const documentPage = await loads(page, documentTheLeadMayOpen(), "document-page");
  Object.assign(results, { tabMs: tab, pageMs: documentPage });
  for (const times of [tab, documentPage]) expect(Math.max(...times)).toBeLessThanOrEqual(BUDGET.pageLoadMs);
});

test("nfr_001 the measure can fail: a tab reply held back longer than the budget is over it", async ({ page }) => {
  await signInAsSeeded(page, userOf("lead"));
  await page.route(/\/api\/v1\/record-documents\//, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, BUDGET.pageLoadMs + 500));
    await route.continue();
  });
  const [time] = await loads(page, interactionWithDocuments(), "document-row");
  expect(time).toBeGreaterThan(BUDGET.pageLoadMs);
});
