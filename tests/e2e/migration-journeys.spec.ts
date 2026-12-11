// F-033 T099 (TS-39; FR-001, FR-017, FR-027, FR-030, SC-001, SC-004, SC-007): the four journeys, in a browser, against the started system
// in simulated mode. Each step is made through the screens, as the person would. The journey fails at the first step that fails.
//   1. A data steward stages, checks, acts on, loads, reconciles and signs off the pack's files, spreadsheet first.
//   2. An engager imports their notebook from the capture inbox.
//   3. A facilitator plans, holds and attaches a transcript to a session; the AI part is held (DEC-F033-01), so the page says so and
//      offers "Add records yourself"; the facilitator records the spot-check and closes it.
//   4. An exporter exports a list and refreshes it.
// Synthetic data only. The expected counts come from the migration answer key, never typed here.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { closestOrganisation } from "../helpers/migration-batches";
import { keyExports } from "../support/export-calls";
import { participant, today, TRANSCRIPT_TEXT } from "../support/knowledge-calls";
import { OWNER_A } from "../support/onenote-calls";
import { moveTo, resetRecords, seededAccount } from "./framework-support";
import { answerKey, loadOrder, openAs, openAsSteward, runStep, stageAndOpen } from "./migration-support";

test.describe.configure({ mode: "serial" });
// A step that cannot be done fails in seconds, with the step named, instead of waiting out the whole journey.
test.use({ actionTimeout: 20_000 });
test.afterAll(async ({ request }) => { await resetRecords(request); });

/** The page of each list the export can start from; a list with no page here is exported through its door in the system tests. */
const PAGE_OF_LIST: Record<string, string> = { stakeholders: "/stakeholders", risks: "/risks", commitments: "/my-commitments" };

/** The words the reconciliation table gives each record table. */
const TABLE_WORDS: Record<string, string> = { contact: "People", account: "Organisations", srih_interaction: "Interactions", srih_link: "Links" };

/** The text beside a label in one exception card, for example the organisation the row names. */
async function valueOf(card: Locator, label: string): Promise<string> {
  return (await card.locator("dt", { hasText: new RegExp(`^${label}$`, "i") }).locator("xpath=following-sibling::dd[1]").innerText()).trim();
}

/** Searches in a card's picker and chooses the option the test says is closest to `wanted` (the steward reads the names and chooses). */
async function choose(card: Locator, searchLabel: string, keywords: string[], wanted: string): Promise<void> {
  const field = card.getByLabel(searchLabel);
  for (const keyword of keywords) {
    await field.fill(keyword);
    await card.getByRole("button", { name: "Search" }).click();
    const options = card.getByRole("option");
    await options.first().waitFor({ timeout: 10_000 }).catch(() => undefined);
    const names = await options.allInnerTexts();
    if (names.length === 0) continue;
    const best = closestOrganisation(names.map((name) => ({ name, accountid: name })), wanted);
    await options.filter({ hasText: best }).first().click();
    return;
  }
  throw new Error(`No ${searchLabel} option for ${wanted}`);
}

/** Acts on each exception the key says the steward acts on, through the card's buttons. */
async function actOnExceptions(page: Page, file: string): Promise<void> {
  for (const key of answerKey.migrationRows.filter((row) => row.file === file && row.stewardActionInTest)) {
    const card = page.getByTestId("exception-row").filter({ has: page.getByRole("heading", { name: `Row ${key.rowNumber}`, exact: true }) });
    await expect(card, `row ${key.rowNumber} of ${file}`).toBeVisible();
    if (key.stewardActionInTest === "accept") {
      const organisation = await valueOf(card, "Organisation");
      await choose(card, "Search organisations", [organisation.split(/[\s&]+/)[0], organisation.slice(0, 3)], organisation);
    }
    if (key.stewardActionInTest === "merge" && (await card.getByLabel("Search people").count()) > 0) {
      const family = await valueOf(card, "Family name");
      await choose(card, "Search people", [family], family);
    }
    await card.getByRole("button", { name: key.stewardActionInTest!.replace(/^./, (letter) => letter.toUpperCase()), exact: true }).click();
    // The backend has the steward's decision: the card stays in the list but offers no action any more.
    await expect(card.getByRole("button", { name: /^(Accept|Merge|Reject)$/ }), `row ${key.rowNumber} of ${file}`).toHaveCount(0, { timeout: 15_000 });
  }
}

test("sc_001 a data steward stages, checks, acts on, loads, reconciles and signs off every file, spreadsheet first", async ({ page }) => {
  test.setTimeout(600_000);
  await openAsSteward(page, "/migration");
  await expect(page.getByTestId("batch-list")).toBeVisible();
  for (const batch of loadOrder()) {
    await moveTo(page, "/migration");
    await stageAndOpen(page, batch.file, batch.templateCode);
    await runStep(page, "Check");
    await actOnExceptions(page, batch.file);
    await runStep(page, "Load");
    // The reconciliation tab says every source row is accounted for, with the key's counts.
    await page.getByRole("tab", { name: "Reconciliation" }).click();
    const report = page.getByRole("tabpanel");
    await expect(report.getByRole("status")).toHaveText("Every source row is accounted for.");
    for (const line of batch.reconciliation) {
      const row = report.getByRole("row").filter({ has: page.getByRole("rowheader", { name: TABLE_WORDS[line.table], exact: true }) });
      const counts = [line.sourceRows, line.loaded, line.merged, line.rejected, line.recordsCreated].map(String);
      await expect(row.getByRole("cell"), `${batch.file} ${line.table}`).toHaveText(counts);
    }
    await runStep(page, "Sign off");
  }
  // The list holds one batch for each file, each signed off.
  await moveTo(page, "/migration");
  await expect(page.getByTestId("batch-row")).toHaveCount(answerKey.batches.length);
});

test("sc_004 an engager imports their notebook from the capture inbox and confirms one page", async ({ page }) => {
  await openAs(page, OWNER_A, "/capture-inbox");
  await page.getByRole("button", { name: "Import from OneNote" }).click();
  const dialog = page.getByTestId("import-onenote-dialog");
  const notebooks = dialog.getByRole("list", { name: "Your notebooks" });
  // The first notebook of the pack, all of its sections.
  await notebooks.getByRole("checkbox").first().check();
  await dialog.getByRole("button", { name: "Import", exact: true }).click();
  await expect(dialog.getByTestId("import-summary")).toContainText(/Created [1-9]/, { timeout: 60_000 });
  await dialog.getByRole("button", { name: "Close" }).click();
  // An imported page is a capture item to review, with the page's own text; the engager confirms the first one.
  const items = page.getByRole("listbox", { name: "Items to confirm" });
  await expect(items.getByRole("option").first()).toBeVisible();
  await items.getByRole("option").first().click();
  await expect(page.getByTestId("capture-review")).toBeVisible();
  // F-018's review asks for what a record needs: a type, a time, a team and a level. The page's own title and time are kept.
  const form = page.getByRole("region", { name: "Review record" });
  await form.getByLabel("Type (Required)").selectOption("Meeting");
  await form.getByLabel("Who can see this (Required)").selectOption({ label: "Network" });
  await form.getByLabel("Sensitivity (Required)").selectOption({ label: "General" });
  // One of our own people, with a role, as the confirm rules ask (F-018).
  await form.getByLabel("Add someone").fill("Synth Internal");
  await form.getByRole("button", { name: "Search", exact: true }).click();
  await form.getByRole("button", { name: /^Add Synth Internal/ }).first().click();
  await form.getByLabel(/^Role for /).first().selectOption({ label: "Distributor" });
  // And one stakeholder from government, with a role.
  await form.getByLabel("Add someone").fill("Faraday");
  await form.getByRole("button", { name: "Search", exact: true }).click();
  await form.getByRole("button", { name: /^Add .*Faraday/ }).first().click();
  await form.getByLabel(/^Role for .*Faraday/).selectOption({ index: 1 });
  const waiting = await items.getByRole("option").count();
  await page.getByRole("button", { name: "Confirm and save" }).click();
  // A confirmed page leaves the inbox: one fewer item waits.
  await expect(items.getByRole("option")).toHaveCount(waiting - 1);
});

test("sc_007 a facilitator plans, holds and closes a session; the AI part is held, so the page offers adding records by hand", async ({ page }) => {
  test.skip(process.env.SRIH_E2E_PEOPLE_SYNCED !== "on", "Run with a migration spec named, or MIGRATION_E2E=on: the participant is a hub user found by name.");
  await openAsSteward(page, "/knowledge-sessions");
  await page.getByRole("button", { name: "Plan a session" }).click();
  const dialog = page.getByTestId("plan-session-dialog");
  await dialog.getByLabel("Title").fill("Synthetic knowledge session");
  const name = seededAccount(participant.hubUserId).displayName;
  await dialog.getByLabel("Participant").fill(name.split(" ")[0]);
  await dialog.getByRole("button", { name: "Search" }).click();
  await dialog.getByRole("option", { name }).click();
  await dialog.getByLabel("Planned date").fill(today());
  await dialog.getByRole("button", { name: "Plan the session" }).click();
  // The session page: planned, then held with the transcript attached.
  const session = page.getByTestId("session-page");
  await expect(session.getByRole("heading", { name: "Synthetic knowledge session" })).toBeVisible();
  await session.getByRole("button", { name: "Mark as held" }).click();
  await session.getByLabel("Attach the transcript (a .txt file)").setInputFiles({ name: "session-transcript.txt", mimeType: "text/plain", buffer: Buffer.from(TRANSCRIPT_TEXT) });
  // Asking for suggestions is held with F-020 (DEC-F033-01): the page says so in words and offers adding records by hand.
  await session.getByRole("button", { name: "Ask for suggestions" }).click();
  await expect(session.getByRole("alert")).toBeVisible();
  await expect(session).toContainText("Add records yourself");
  await expect(session).toContainText("No suggestions yet.");
  await session.getByRole("button", { name: "Record the spot-check" }).click();
  await session.getByRole("button", { name: "Close the session" }).click();
  await expect(session.getByRole("list", { name: "Steps" }).getByRole("listitem").last()).toHaveAttribute("aria-current", "step");
  // The list names the session.
  await moveTo(page, "/knowledge-sessions");
  await expect(page.getByTestId("session-list")).toContainText("Synthetic knowledge session");
});

test("fr_030 an exporter exports a list, then exports it again and replaces the workbook after the warning", async ({ page }) => {
  const entry = keyExports.find((candidate) => candidate.allowed && PAGE_OF_LIST[candidate.listId] !== undefined)!;
  expect(entry, "the key names an allowed export of a list with a page").toBeTruthy();
  await openAs(page, entry.userId, PAGE_OF_LIST[entry.listId]);
  const button = page.getByRole("button", { name: "Export to Excel" });
  await button.click();
  const result = page.getByTestId("export-result");
  await expect(result).toContainText(/\d+ rows? written/, { timeout: 60_000 });
  // A second export finds the workbook and asks first (P-07); nothing is replaced until the user says so.
  await button.click();
  const warning = page.getByTestId("replace-workbook-dialog");
  await expect(warning).toContainText("Refreshing replaces the list in your workbook.");
  await warning.getByRole("button", { name: "Replace the workbook" }).click();
  await expect(result).toContainText(/\d+ rows? written/, { timeout: 60_000 });
});
