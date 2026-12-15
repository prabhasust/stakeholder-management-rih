// F-016 T036 (TS-32; NFR-001, NFR-PERF-02, NFR-PERF-03, NFR-INT-09, SC-010): the timeline's speed on the started system,
// simulated mode, Local pack. `npm run test:perf:interactions`.
// Binding:
// - at least 95% of loads of a person page and of an organisation page show the first timeline page within 3 s;
// - at least 95% of keyword filters show their result within 5 s;
// - store calls for one timeline page: at most 8 for a person and 14 for an organisation (nfr-verification-plan.md).
// The store-call part starts a system of its own in this process (`startSystem()`), so the records mock's request log
// can be read; calls are counted by the request id the test sends. Figures: test-results/interaction-timeline-performance.json.
import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { startSystem } from "../helpers/started-system";
import { moveTo, signInAsSeeded, webMode } from "../e2e/framework-support";
import { openInteractionsTab } from "../e2e/timeline-support";
import { interactionDoors, keyTimelines, seededInteraction, type CaseTimeline } from "../support/interaction-doors";

/** Runs per measured part; the plan (nfr-verification-plan.md) names 40. */
const RUNS = 40;
const BUDGET = { p95PageLoadMs: 3000, p95FilterMs: 5000, storeCalls: { person: 8, organisation: 14 } };

test.skip(webMode() !== "simulated", "The timeline is measured in the simulated build only.");

/** The value at or below which 95% of the measurements fall (nearest rank). */
function p95(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.ceil(0.95 * sorted.length) - 1];
}

/** A timeline of the key the user may open and that has entries, so the first page has content. */
function timelineOf(recordType: "person" | "organisation"): CaseTimeline {
  const found = keyTimelines().find((timeline) => timeline.recordType === recordType && timeline.expect === "ok" && timeline.entries.length > 0);
  if (found === undefined) throw new Error(`The interaction key holds no ${recordType} timeline with entries.`);
  return found;
}

const results: Record<string, unknown> = { budget: BUDGET, runs: RUNS };
test.afterAll(() => {
  mkdirSync("test-results", { recursive: true });
  writeFileSync("test-results/interaction-timeline-performance.json", `${JSON.stringify(results, null, 2)}\n`);
});

/** The identity mock limits token requests per minute (F-004): every part after the first waits out that minute, outside the measurement. */
const IDENTITY_MOCK_WINDOW_MS = 61_000;
let aPartHasRun = false;
async function signInForPart(page: Page, user: string): Promise<void> {
  if (aPartHasRun) await page.waitForTimeout(IDENTITY_MOCK_WINDOW_MS);
  aPartHasRun = true;
  await signInAsSeeded(page, user);
}

/**
 * Opens one record page `RUNS` times, timed until its first timeline entry shows. The app is left for the home page before
 * each run: moving to the address already shown would not load anything, and the entry on screen would be measured again.
 * This is a page opened inside the signed-in app (the data is read again each time), not a reload of the app itself.
 */
async function measureLoads(page: Page, path: string): Promise<{ loadsMs: number[]; p95Ms: number }> {
  const loadsMs: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    await moveTo(page, "/");
    await expect(page.getByTestId("summary-column-timeline")).toHaveCount(0);
    const started = Date.now();
    await moveTo(page, path);
    // The history is drawn when the page opens, on a tab not yet chosen, so "attached" is when it has arrived.
    await expect(page.getByTestId("summary-column-timeline").getByTestId("timeline-entry").first()).toBeAttached();
    loadsMs.push(Date.now() - started);
  }
  return { loadsMs, p95Ms: p95(loadsMs) };
}

test("the person page shows its first timeline page within the budget", async ({ page }) => {
  const timeline = timelineOf("person");
  await signInForPart(page, timeline.seededUser);
  const measured = await measureLoads(page, `/stakeholders/people/${timeline.recordId}`);
  results.person = measured;
  expect(measured.p95Ms, "person page with timeline: p95").toBeLessThanOrEqual(BUDGET.p95PageLoadMs);
});

test("the organisation page shows its first timeline page within the budget", async ({ page }) => {
  const timeline = timelineOf("organisation");
  await signInForPart(page, timeline.seededUser);
  const measured = await measureLoads(page, `/stakeholders/organisations/${timeline.recordId}`);
  results.organisation = measured;
  expect(measured.p95Ms, "organisation page with timeline: p95").toBeLessThanOrEqual(BUDGET.p95PageLoadMs);
});

test("keyword filters show their result within the budget", async ({ page }) => {
  const timeline = timelineOf("person");
  await signInForPart(page, timeline.seededUser);
  await moveTo(page, `/stakeholders/people/${timeline.recordId}`);
  await openInteractionsTab(page);
  const column = page.getByTestId("summary-column-timeline");
  await expect(column.getByTestId("timeline-entry").first()).toBeVisible();
  // Each keyword is a word of an entry's subject (the keyword is matched on subject and summary, never on a name), so
  // each filter finds something.
  const words = timeline.entries.flatMap((entry) => seededInteraction(entry.id).subject.split(/\s+/)).filter((word) => /^[A-Za-z]{5,}$/.test(word));
  if (words.length === 0) throw new Error("No subject on the timeline holds a word of five letters to filter by.");
  const filtersMs: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    const word = words[run % words.length];
    await column.getByLabel("Keyword").fill(word);
    const started = Date.now();
    await page.keyboard.press("Enter");
    await expect(column.getByTestId("timeline-filters")).toContainText(word);
    await expect(column.getByTestId("timeline-entry").first()).toBeVisible();
    filtersMs.push(Date.now() - started);
    await column.getByRole("button", { name: "Clear all filters" }).click();
  }
  results.keywordFilter = { filtersMs, p95Ms: p95(filtersMs) };
  expect(p95(filtersMs), "keyword filter: p95").toBeLessThanOrEqual(BUDGET.p95FilterMs);
});

test("store calls for one timeline page stay within budget", async () => {
  const system = await startSystem();
  try {
    const person = timelineOf("person");
    const organisation = timelineOf("organisation");
    // The store calls a door made: every call the records mock logged with the door's request id, less F-006's access-log
    // entries (written by the service identity for restricted rows, F-006's own rule, not a read).
    const kinds = (requestId: string) => {
      const counted: Record<string, number> = {};
      for (const entry of system.records.requestLog()) {
        if (entry.requestIdentifier !== requestId || entry.outcome.startsWith("createAccessLogEntry")) continue;
        counted[entry.outcome] = (counted[entry.outcome] ?? 0) + 1;
      }
      return counted;
    };
    const total = (counted: Record<string, number>) => Object.values(counted).reduce((sum, count) => sum + count, 0);
    const personId = randomUUID();
    const organisationId = randomUUID();
    const personReply = await interactionDoors.getTimeline(system, await system.tokenFor(person.seededUser), { recordType: "person", recordId: person.recordId }, personId);
    expect(personReply.status).toBe(200);
    const organisationReply = await interactionDoors.getTimeline(system, await system.tokenFor(organisation.seededUser), { recordType: "organisation", recordId: organisation.recordId }, organisationId);
    expect(organisationReply.status).toBe(200);
    const byKind = { person: kinds(personId), organisation: kinds(organisationId) };
    results.storeCalls = { person: total(byKind.person), organisation: total(byKind.organisation) };
    results.storeCallKinds = byKind;
    expect.soft(total(byKind.person), `person timeline store calls ${JSON.stringify(byKind.person)}`).toBeLessThanOrEqual(BUDGET.storeCalls.person);
    expect.soft(total(byKind.organisation), `organisation timeline store calls ${JSON.stringify(byKind.organisation)}`).toBeLessThanOrEqual(BUDGET.storeCalls.organisation);
  } finally {
    await system.stop();
  }
});
