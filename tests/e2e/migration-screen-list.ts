// F-033 browser specs (TS-37 accessibility, TS-38 pictures): every screen and state of contracts/migration-screens-ui.md (UI-01 to
// UI-10), each with the steps that put the browser on it. One list serves both specs, so a screen added here is checked and
// photographed, and a screen left off is in neither. Synthetic data only.
// States the backend would have to be broken to show (empty, error, refused, hidden, held) are made by changing the reply in the browser,
// as the F-025 specs do; the backend's own answers are tested at its doors in tests/system.
import { expect, type Browser, type Locator, type Page } from "@playwright/test";
import { seededAccount, moveTo } from "./framework-support";
import { OWNER_A } from "../support/onenote-calls";
import { participant, today } from "../support/knowledge-calls";
import { keyExports } from "../support/export-calls";
import { loadOrder, openAs, openAsSteward, runStep, stageAndOpen, stageThroughDialog } from "./migration-support";

export interface MigrationScreen {
  id: string;
  /** The screen of contracts/migration-screens-ui.md. */
  ui: string;
  state: string;
  /** Signs the right user in, puts the browser on the screen in this state, and waits until it shows. */
  open: (page: Page) => Promise<void>;
  /** What shows when the screen is ready, for the specs that wait on it. */
  ready: (page: Page) => Locator;
}

/** Changes one read of the backend before the page sees it: the real reply with `change` applied, or a problem status. */
export async function changeReply(page: Page, pattern: string, change: ((body: Record<string, unknown>) => void) | number, method = "GET"): Promise<void> {
  await page.route(pattern, async (route) => {
    if (route.request().method() !== method) { await route.fallback(); return; }
    if (typeof change === "number") {
      await route.fulfill({ status: change, contentType: "application/problem+json", body: JSON.stringify({ type: "urn:srih:problem:unavailable", title: "Problem", status: change }) });
      return;
    }
    const real = await route.fetch().catch(() => undefined);
    if (real === undefined) return;
    const body = await real.json() as Record<string, unknown>;
    change(body);
    await route.fulfill({ response: real, json: body });
  });
}

/** A refused step, as the backend answers it: a 409 whose detail is the refusal code. */
const refuse = (page: Page, pattern: string, code: string) =>
  page.route(pattern, (route) => route.request().method() === "POST"
    ? route.fulfill({ status: 409, contentType: "application/problem+json", body: JSON.stringify({ type: "urn:srih:problem:conflict", title: "Someone changed this first.", status: 409, detail: code }) })
    : route.fallback());

/** Holds a reply back until the returned function is called, so a loading state can be seen. */
async function holdReply(page: Page, pattern: string): Promise<() => void> {
  let release: () => void = () => undefined;
  const held = new Promise<void>((resume) => { release = resume; });
  await page.route(pattern, async (route) => { await held; await route.continue().catch(() => undefined); });
  return release;
}

// ---------------------------------------------------------------------------------------------------------------- the rehearsal

/** The batches the steward screens need, made through the screens in the key's order. Done once for a run: a second call finds them. */
export async function prepareRehearsal(browser: Browser): Promise<void> {
  const page = await browser.newPage({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 } });
  try {
    await openAsSteward(page, "/migration");
    await expect(page.getByTestId("batch-list")).toBeVisible();
    // Wait until the list has shown its rows (or its empty words), so a list still loading is not taken for an empty one.
    await expect(page.getByTestId("batch-row").first().or(page.getByText("No imports yet."))).toBeVisible();
    if ((await page.getByTestId("batch-row").count()) >= 4) return;
    for (const batch of loadOrder().slice(0, 3)) {
      await moveTo(page, "/migration");
      await stageAndOpen(page, batch.file, batch.templateCode);
      await runStep(page, "Check");
      // The people file keeps its exceptions open, so the exception cards can be seen. The spreadsheet and organisations load.
      if (batch.file === "aria-people.csv") continue;
      await runStep(page, "Load");
      if (batch.file.endsWith(".xlsx")) await runStep(page, "Sign off");
    }
    // The history file is staged only: a batch on its first step.
    await moveTo(page, "/migration");
    await stageAndOpen(page, "aria-history.csv", "aria-history");
  } finally {
    await page.close();
  }
}

/** Opens one batch of the rehearsal from the list by its file name. */
async function openBatch(page: Page, file: string): Promise<void> {
  await openAsSteward(page, "/migration");
  await page.getByRole("button", { name: file, exact: true }).first().click();
  await expect(page.getByTestId("batch-page")).toBeVisible();
}

const batchPage = (page: Page) => page.getByTestId("batch-page");
const list = (page: Page) => page.getByTestId("batch-list");

// ---------------------------------------------------------------------------------------------------------------- UI-01 to UI-04

const STEWARD_SCREENS: MigrationScreen[] = [
  { id: "ui01-loaded", ui: "UI-01", state: "loaded", ready: (page) => page.getByTestId("batch-row").first(), open: async (page) => { await openAsSteward(page, "/migration"); await expect(page.getByTestId("batch-row").first()).toBeVisible(); } },
  { id: "ui01-loading", ui: "UI-01", state: "loading", ready: (page) => page.getByTestId("skeleton").first(), open: async (page) => {
    await page.route("**/api/v1/migration/batches?*", () => undefined);
    await openAsSteward(page, "/migration");
    await expect(page.getByTestId("skeleton").first()).toBeVisible();
  } },
  { id: "ui01-empty", ui: "UI-01", state: "empty", ready: (page) => page.getByText("No imports yet."), open: async (page) => {
    await changeReply(page, "**/api/v1/migration/batches?*", (body) => { body.batches = []; delete body.nextCursor; });
    await openAsSteward(page, "/migration");
    await expect(page.getByText("No imports yet.")).toBeVisible();
  } },
  { id: "ui01-error", ui: "UI-01", state: "error", ready: (page) => page.getByRole("button", { name: "Try again" }), open: async (page) => {
    await changeReply(page, "**/api/v1/migration/batches?*", 503);
    await openAsSteward(page, "/migration");
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  } },
  { id: "ui02-dialog", ui: "UI-02", state: "choosing", ready: (page) => page.getByTestId("start-import-dialog"), open: async (page) => {
    await openAsSteward(page, "/migration");
    await page.getByRole("button", { name: "Start an import" }).click();
    await expect(page.getByTestId("start-import-dialog")).toBeVisible();
  } },
  { id: "ui02-staging", ui: "UI-02", state: "loading (staging)", ready: (page) => page.getByRole("button", { name: "Staging" }), open: async (page) => {
    await openAsSteward(page, "/migration");
    await holdReply(page, "**/api/v1/migration/batches");
    await page.getByRole("button", { name: "Start an import" }).click();
    const dialog = page.getByTestId("start-import-dialog");
    await dialog.getByLabel("Template").selectOption("aria-history");
    await dialog.getByLabel("CSV file").setInputFiles({ name: "aria-history.csv", mimeType: "text/csv", buffer: Buffer.from("x") });
    await dialog.getByRole("button", { name: "Stage the file" }).click();
    await expect(dialog.getByRole("button", { name: "Staging" })).toBeVisible();
  } },
  { id: "ui02-staged", ui: "UI-02", state: "staged, columns left out", ready: (page) => page.getByTestId("start-import-dialog").getByRole("status"), open: async (page) => {
    await openAsSteward(page, "/migration");
    await stageThroughDialog(page, "aria-history.csv", "aria-history");
  } },
  { id: "ui02-not-in-shape", ui: "UI-02", state: "refused: file not in shape", ready: (page) => page.getByTestId("start-import-dialog").getByRole("alert"), open: async (page) => {
    await openAsSteward(page, "/migration");
    await page.getByRole("button", { name: "Start an import" }).click();
    const dialog = page.getByTestId("start-import-dialog");
    await dialog.getByLabel("Template").selectOption("aria-people");
    await dialog.getByLabel("CSV file").setInputFiles({ name: "wrong.csv", mimeType: "text/csv", buffer: Buffer.from("Colour,Shape\nred,round\n") });
    await dialog.getByRole("button", { name: "Stage the file" }).click();
    await expect(dialog.getByRole("alert")).toBeVisible();
  } },
  { id: "ui03-staged", ui: "UI-03", state: "staged (Check offered)", ready: (page) => page.getByRole("button", { name: "Check", exact: true }), open: async (page) => { await openBatch(page, "aria-history.csv"); await expect(page.getByRole("button", { name: "Check", exact: true })).toBeVisible(); } },
  { id: "ui03-loading", ui: "UI-03", state: "loading", ready: (page) => page.getByTestId("skeleton").first(), open: async (page) => {
    await openAsSteward(page, "/migration");
    await page.getByRole("button", { name: "aria-history.csv", exact: true }).first().waitFor();
    await page.route(/\/api\/v1\/migration\/batches\/[0-9a-f-]{36}$/, () => undefined);
    await page.getByRole("button", { name: "aria-history.csv", exact: true }).first().click();
    await expect(page.getByTestId("skeleton").first()).toBeVisible();
  } },
  { id: "ui03-error", ui: "UI-03", state: "error", ready: (page) => page.getByRole("button", { name: "Try again" }), open: async (page) => {
    await openAsSteward(page, "/migration");
    await changeReply(page, /\/api\/v1\/migration\/batches\/[0-9a-f-]{36}$/ as unknown as string, 503);
    await page.getByRole("button", { name: "aria-history.csv", exact: true }).first().click();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  } },
  { id: "ui03-step-running", ui: "UI-03", state: "loading (step running)", ready: (page) => page.getByRole("status").filter({ hasText: /Checked \d+ of \d+/ }), open: async (page) => {
    await openBatch(page, "aria-history.csv");
    let calls = 0;
    await page.route("**/api/v1/migration/batches/*/check", async (route) => {
      calls += 1;
      if (calls > 1) { await new Promise(() => undefined); return; }
      await route.fulfill({ json: { status: "checking", done: 20, remaining: 30 } });
    });
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: /Checked \d+ of \d+/ })).toBeVisible();
  } },
  { id: "ui03-refused-spreadsheet-first", ui: "UI-03", state: "refused: spreadsheet_first", ready: (page) => batchPage(page).getByRole("alert"), open: async (page) => {
    await openBatch(page, "aria-history.csv");
    await refuse(page, "**/api/v1/migration/batches/*/check", "spreadsheet_first");
    await page.getByRole("button", { name: "Check", exact: true }).click();
    await expect(batchPage(page).getByRole("alert")).toBeVisible();
  } },
  { id: "ui03-refused-exceptions-open", ui: "UI-03", state: "refused: exceptions_open", ready: (page) => batchPage(page).getByRole("alert"), open: async (page) => {
    await openBatch(page, "aria-people.csv");
    await page.getByRole("button", { name: "Load", exact: true }).click();
    await expect(batchPage(page).getByRole("alert")).toBeVisible();
  } },
  { id: "ui03-refused-batch-closed", ui: "UI-03", state: "refused: batch_closed", ready: (page) => page.getByTestId("exception-row").first().getByRole("alert"), open: async (page) => {
    await openBatch(page, "aria-people.csv");
    await refuse(page, "**/api/v1/migration/batches/*/rows/*/action", "batch_closed");
    await page.getByTestId("exception-row").first().getByRole("button", { name: "Reject" }).click();
    await expect(page.getByTestId("exception-row").first().getByRole("alert")).toBeVisible();
  } },
  { id: "ui04-exceptions", ui: "UI-04", state: "exceptions with Accept, Merge, Reject", ready: (page) => page.getByTestId("exception-row").first(), open: async (page) => {
    await openBatch(page, "aria-people.csv");
    await expect(page.getByTestId("exception-row").first()).toBeVisible();
  } },
  { id: "ui04-masked", ui: "UI-04", state: "masked field (Hidden)", ready: (page) => page.getByTestId("exception-row").first().getByText("Hidden").first(), open: async (page) => {
    await changeReply(page, "**/api/v1/migration/batches/*/rows*", (body) => {
      for (const row of body.rows as Array<{ maskedFields: string[] }>) row.maskedFields = ["workEmail", "workPhone"];
    });
    await openBatch(page, "aria-people.csv");
    await expect(page.getByTestId("exception-row").first().getByText("Hidden").first()).toBeVisible();
  } },
  { id: "ui04-empty", ui: "UI-04", state: "empty (No exceptions.)", ready: (page) => page.getByText("No exceptions."), open: async (page) => {
    await changeReply(page, "**/api/v1/migration/batches/*/rows*", (body) => { body.rows = []; delete body.nextCursor; });
    await openBatch(page, "aria-people.csv");
    await expect(page.getByText("No exceptions.")).toBeVisible();
  } },
  { id: "ui03-all-rows", ui: "UI-03", state: "All rows tab", ready: (page) => page.getByRole("tabpanel").getByRole("table"), open: async (page) => {
    await openBatch(page, "aria-people.csv");
    await page.getByRole("tab", { name: "All rows" }).click();
    await expect(page.getByRole("tabpanel").getByRole("table")).toBeVisible();
  } },
  { id: "ui03-conflicts", ui: "UI-03", state: "Conflict report tab", ready: (page) => page.getByRole("tabpanel").getByRole("table"), open: async (page) => {
    await openBatch(page, "aria-people.csv");
    await page.getByRole("tab", { name: "Conflict report" }).click();
    await expect(page.getByRole("tabpanel").getByRole("table")).toBeVisible();
  } },
  { id: "ui03-loaded-reconciliation", ui: "UI-03", state: "loaded: Reconciliation tab and Sign off", ready: (page) => page.getByRole("button", { name: "Sign off", exact: true }), open: async (page) => {
    await openBatch(page, "aria-organisations.csv");
    await page.getByRole("tab", { name: "Reconciliation" }).click();
    await expect(page.getByRole("tabpanel").getByRole("status")).toHaveText("Every source row is accounted for.");
    await expect(page.getByRole("button", { name: "Sign off", exact: true })).toBeVisible();
  } },
];

// ---------------------------------------------------------------------------------------------------------------- UI-05

const ONENOTE_SCREENS: MigrationScreen[] = [
  { id: "ui05-notebooks", ui: "UI-05", state: "your notebooks", ready: (page) => page.getByTestId("import-onenote-dialog").getByRole("list", { name: "Your notebooks" }), open: async (page) => {
    await openAs(page, OWNER_A, "/capture-inbox");
    await page.getByRole("button", { name: "Import from OneNote" }).click();
    await expect(page.getByTestId("import-onenote-dialog").getByRole("list", { name: "Your notebooks" })).toBeVisible();
  } },
  { id: "ui05-loading", ui: "UI-05", state: "loading", ready: (page) => page.getByTestId("import-onenote-dialog").getByRole("status"), open: async (page) => {
    await openAs(page, OWNER_A, "/capture-inbox");
    await page.route("**/api/v1/onenote/notebooks*", () => undefined);
    await page.getByRole("button", { name: "Import from OneNote" }).click();
    await expect(page.getByTestId("import-onenote-dialog").getByRole("status")).toBeVisible();
  } },
  { id: "ui05-empty", ui: "UI-05", state: "empty (You have no notebooks.)", ready: (page) => page.getByText("You have no notebooks."), open: async (page) => {
    await changeReply(page, "**/api/v1/onenote/notebooks*", (body) => { body.notebooks = []; });
    await openAs(page, OWNER_A, "/capture-inbox");
    await page.getByRole("button", { name: "Import from OneNote" }).click();
    await expect(page.getByText("You have no notebooks.")).toBeVisible();
  } },
  { id: "ui05-error", ui: "UI-05", state: "error (connector down)", ready: (page) => page.getByTestId("import-onenote-dialog").getByRole("button", { name: "Try again" }), open: async (page) => {
    await changeReply(page, "**/api/v1/onenote/notebooks*", 503);
    await openAs(page, OWNER_A, "/capture-inbox");
    await page.getByRole("button", { name: "Import from OneNote" }).click();
    await expect(page.getByTestId("import-onenote-dialog").getByRole("button", { name: "Try again" })).toBeVisible();
  } },
  { id: "ui05-summary", ui: "UI-05", state: "summary: created, skipped, not imported", ready: (page) => page.getByTestId("import-summary"), open: async (page) => {
    await openAs(page, OWNER_A, "/capture-inbox");
    await page.getByRole("button", { name: "Import from OneNote" }).click();
    const dialog = page.getByTestId("import-onenote-dialog");
    await dialog.getByRole("list", { name: "Your notebooks" }).getByRole("checkbox").first().check();
    await dialog.getByRole("button", { name: "Import", exact: true }).click();
    await expect(dialog.getByTestId("import-summary")).toBeVisible({ timeout: 60_000 });
  } },
];

// ---------------------------------------------------------------------------------------------------------------- UI-07, UI-08

/** Plans the pack's session as the steward, through the dialog, and leaves the browser on its page. */
async function planSession(page: Page, title: string): Promise<void> {
  await openAsSteward(page, "/knowledge-sessions");
  await page.getByRole("button", { name: "Plan a session" }).click();
  const dialog = page.getByTestId("plan-session-dialog");
  await dialog.getByLabel("Title").fill(title);
  const name = seededAccount(participant.hubUserId).displayName;
  // The search is asked again if its answer has not come back with the name (the people search is the register's and can be slow to warm).
  await expect(async () => {
    await dialog.getByLabel("Participant").fill(name.split(" ")[0]);
    await dialog.getByRole("button", { name: "Search" }).click();
    await dialog.getByRole("option", { name }).click({ timeout: 5_000 });
  }).toPass({ timeout: 40_000 });
  await dialog.getByLabel("Planned date").fill(today());
  await dialog.getByRole("button", { name: "Plan the session" }).click();
  await expect(page.getByTestId("session-page")).toBeVisible();
}

const sessionPage = (page: Page) => page.getByTestId("session-page");

const KNOWLEDGE_SCREENS: MigrationScreen[] = [
  { id: "ui07-list", ui: "UI-07", state: "loaded", ready: (page) => page.getByTestId("session-list"), open: async (page) => {
    await planSession(page, "Synthetic session for the list");
    await moveTo(page, "/knowledge-sessions");
    await expect(page.getByTestId("session-list").getByRole("button", { name: "Synthetic session for the list" }).first()).toBeVisible();
  } },
  { id: "ui07-empty", ui: "UI-07", state: "empty (No sessions yet.)", ready: (page) => page.getByText("No sessions yet."), open: async (page) => {
    await changeReply(page, "**/api/v1/knowledge-sessions?*", (body) => { body.sessions = []; delete body.nextCursor; });
    await openAsSteward(page, "/knowledge-sessions");
    await expect(page.getByText("No sessions yet.")).toBeVisible();
  } },
  { id: "ui07-error", ui: "UI-07", state: "error", ready: (page) => page.getByRole("button", { name: "Try again" }), open: async (page) => {
    await changeReply(page, "**/api/v1/knowledge-sessions?*", 503);
    await openAsSteward(page, "/knowledge-sessions");
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  } },
  { id: "ui07-loading", ui: "UI-07", state: "loading", ready: (page) => page.getByTestId("skeleton").first(), open: async (page) => {
    await page.route("**/api/v1/knowledge-sessions?*", () => undefined);
    await openAsSteward(page, "/knowledge-sessions");
    await expect(page.getByTestId("skeleton").first()).toBeVisible();
  } },
  { id: "ui07-plan-dialog", ui: "UI-07", state: "plan a session (dialog)", ready: (page) => page.getByTestId("plan-session-dialog"), open: async (page) => {
    await openAsSteward(page, "/knowledge-sessions");
    await page.getByRole("button", { name: "Plan a session" }).click();
    await expect(page.getByTestId("plan-session-dialog")).toBeVisible();
  } },
  { id: "ui08-planned", ui: "UI-08", state: "planned: Mark as held", ready: (page) => sessionPage(page).getByRole("button", { name: "Mark as held" }), open: async (page) => {
    await planSession(page, "Synthetic session, planned");
    await expect(sessionPage(page).getByRole("button", { name: "Mark as held" })).toBeVisible();
  } },
  { id: "ui08-held-ai-unavailable", ui: "UI-08", state: "held, AI unavailable (Add records yourself)", ready: (page) => sessionPage(page).getByText("Add records yourself", { exact: true }), open: async (page) => {
    await planSession(page, "Synthetic session, held");
    await sessionPage(page).getByRole("button", { name: "Mark as held" }).click();
    await sessionPage(page).getByLabel("Attach the transcript (a .txt file)").setInputFiles({ name: "session-transcript.txt", mimeType: "text/plain", buffer: Buffer.from("A line of the scripted talk.") });
    await sessionPage(page).getByRole("button", { name: "Ask for suggestions" }).click();
    await expect(sessionPage(page).getByText("Add records yourself", { exact: true })).toBeVisible();
  } },
  { id: "ui08-error", ui: "UI-08", state: "error", ready: (page) => page.getByRole("button", { name: "Try again" }), open: async (page) => {
    await planSession(page, "Synthetic session, error");
    await changeReply(page, /\/api\/v1\/knowledge-sessions\/[0-9a-f-]{36}$/ as unknown as string, 503);
    await page.reload();
    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  } },
  { id: "ui08-not-available-yet", ui: "UI-08", state: "refused: not_available_yet", ready: (page) => sessionPage(page).getByRole("alert"), open: async (page) => {
    await planSession(page, "Synthetic session, refused");
    await sessionPage(page).getByRole("button", { name: "Mark as held" }).click();
    await refuse(page, "**/api/v1/knowledge-sessions/*/step", "proposals_open");
    await sessionPage(page).getByRole("button", { name: "Record the spot-check" }).click();
    await expect(sessionPage(page).getByRole("alert")).toBeVisible();
  } },
];

// ---------------------------------------------------------------------------------------------------------------- UI-09, UI-10

const exporter = () => keyExports.find((candidate) => candidate.allowed && candidate.listId === "stakeholders") ?? keyExports.find((candidate) => candidate.allowed)!;
const exportPage = () => (exporter().listId === "risks" ? "/risks" : exporter().listId === "commitments" ? "/my-commitments" : "/stakeholders");

const EXPORT_SCREENS: MigrationScreen[] = [
  { id: "ui09-button", ui: "UI-09", state: "Export to Excel offered", ready: (page) => page.getByRole("button", { name: "Export to Excel" }), open: async (page) => {
    await openAs(page, exporter().userId, exportPage());
    await expect(page.getByRole("button", { name: "Export to Excel" })).toBeVisible();
  } },
  { id: "ui09-working", ui: "UI-09", state: "loading (working)", ready: (page) => page.getByRole("status").filter({ hasText: "Working" }), open: async (page) => {
    await openAs(page, exporter().userId, exportPage());
    await holdReply(page, "**/api/v1/exports");
    await page.getByRole("button", { name: "Export to Excel" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Working" })).toBeVisible();
  } },
  { id: "ui09-result-left-out", ui: "UI-09", state: "result with the left-out note", ready: (page) => page.getByTestId("export-result"), open: async (page) => {
    await openAs(page, exporter().userId, exportPage());
    await page.route("**/api/v1/exports", (route) => route.request().method() === "POST"
      ? route.fulfill({ json: { workbookName: "stakeholders.xlsx", rowCount: 12, openUrl: "https://example.invalid/workbook", leftOutColumns: ["Work phone"], leftOutRowCount: 1 } })
      : route.fallback());
    await page.getByRole("button", { name: "Export to Excel" }).click();
    await expect(page.getByTestId("export-result")).toContainText("Some columns or rows weren't exported");
  } },
  { id: "ui09-error", ui: "UI-09", state: "error", ready: (page) => page.getByRole("alert"), open: async (page) => {
    await openAs(page, exporter().userId, exportPage());
    await changeReply(page, "**/api/v1/exports", 503, "POST");
    await page.getByRole("button", { name: "Export to Excel" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
  } },
  { id: "ui09-too-many-rows", ui: "UI-09", state: "refused: too_many_rows", ready: (page) => page.getByRole("alert"), open: async (page) => {
    await openAs(page, exporter().userId, exportPage());
    await refuse(page, "**/api/v1/exports", "too_many_rows");
    await page.getByRole("button", { name: "Export to Excel" }).click();
    await expect(page.getByRole("alert")).toContainText("more than 10,000 rows");
  } },
  { id: "ui10-replace", ui: "UI-10", state: "Refresh warning (replace the workbook?)", ready: (page) => page.getByTestId("replace-workbook-dialog"), open: async (page) => {
    await openAs(page, exporter().userId, exportPage());
    await refuse(page, "**/api/v1/exports", "refresh_overwrites");
    await page.getByRole("button", { name: "Export to Excel" }).click();
    await expect(page.getByTestId("replace-workbook-dialog")).toBeVisible();
  } },
];

export const MIGRATION_SCREENS: MigrationScreen[] = [...STEWARD_SCREENS, ...ONENOTE_SCREENS, ...KNOWLEDGE_SCREENS, ...EXPORT_SCREENS];

/** Screens that need the hub users' names (a session is planned with a participant found by name). */
export const NEEDS_PEOPLE = (screen: MigrationScreen): boolean => screen.ui === "UI-07" || screen.ui === "UI-08";

export { list as batchListLocator };
