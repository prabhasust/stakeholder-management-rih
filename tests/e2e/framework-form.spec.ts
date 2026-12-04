// T030 (TS-25, TS-38 end to end; FR-022 to FR-028, NFR-INT-03, NFR-AVL-12, SIM-MCK-05, SC-005): the form building block
// on the proving record page, in the browser, through the started system's test-only proving write door
// (`startSystem({ provingWriteDoor: true })` in global-setup.ts) and CON-08 to the records mock.
//
// GAP-F013-01: no merged write door can show an ordinary field edit, so Story 4 scenarios 2 to 11 are proved here against
// the test-only door and repeated by F-014's first write door through its own. The door-level half of TS-25 and TS-26
// (refusals before any store call, decide before replay) is in tests/system/framework-form.test.ts.
//
// Two kinds of fault are used:
// - the records mock's own fault modes (throttled, slow, down, bad data), set through mock control: the real backend and
//   connector meet them;
// - faults between the browser and the backend (a dropped reply, no answer, a 401 after the session ended, one call of
//   several failing), made with Playwright's `route`, because only the browser's side of the connection can drop them.
//
// Each test starts from the seed: the records run is reset first, which also empties the mock's request log.
import { expect, test, type APIRequestContext, type Page, type Request, type Route } from "@playwright/test";
import { pageIds, userWithMostRecords } from "../helpers/framework-key";
import { moveTo, setRecordsFault, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The proving pages and the proving door exist in the simulated build only.");

const editor = () => userWithMostRecords("issue");
const firstIssue = () => pageIds(editor(), 1)[0];
const DOOR_PATH = "**/api/test/records/issue/**";
const TITLE_COLUMN = "srih_title";

const UNAVAILABLE_WORDS = "The hub could not save this change. Nothing was changed. Try again.";
const THROTTLED_WORDS = "The hub is busy right now. Your change was not saved. Try again in a minute.";
const NO_ANSWER_WORDS = "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes.";
const CONFLICT_WORDS = "Someone changed this first. Nothing was changed.";
const SIGN_IN_WORDS = "We could not confirm your sign-in. Please sign in again.";

// ----- mock control -----

const controlHeaders = () => ({ authorization: `Bearer ${process.env.SRIH_E2E_RECORDS_CREDENTIAL}` });
const runAddress = () => `${process.env.SRIH_E2E_CONTROL_URL}/v1/mock-runs/${process.env.SRIH_E2E_RECORDS_RUN_ID}`;

/** Puts the records run back to its seed, with no fault and an empty request log. */
async function resetRecords(request: APIRequestContext): Promise<void> {
  const reply = await request.post(`${runAddress()}/reset`, { headers: controlHeaders(), data: {} });
  expect(reply.status()).toBe(204);
}

/** The issue-title changes the records mock received and applied (a `writeRecord` that carried the title column). */
async function appliedTitleChanges(request: APIRequestContext): Promise<number> {
  const reply = await request.get(`${runAddress()}/status`, { headers: controlHeaders() });
  expect(reply.status()).toBe(200);
  const log = ((await reply.json()) as { requestLog: Array<{ outcome: string; fieldNames: string[] }> }).requestLog;
  return log.filter((entry) => /^writeRecord:2\d\d$/.test(entry.outcome) && entry.fieldNames.includes(TITLE_COLUMN)).length;
}

// ----- the page -----

interface ShownRecord { version: string; title: string }

/** Waits for the next read of the issue through the record door and returns its version and title. */
async function nextRead(page: Page, id: string): Promise<ShownRecord> {
  const reply = await page.waitForResponse((response) =>
    response.request().method() === "GET" && new URL(response.url()).pathname === `/api/v1/records/issue/${id}`);
  expect(reply.status()).toBe(200);
  const body = (await reply.json()) as { version: string; fields: { title?: string } };
  return { version: body.version, title: body.fields.title ?? "" };
}

/** Signs in as the editor, opens the issue's record page and returns what it read. */
async function openIssue(page: Page, id = firstIssue()): Promise<ShownRecord> {
  await signInAsSeeded(page, editor().user);
  const read = nextRead(page, id);
  await moveTo(page, `/framework/records/issue/${id}`);
  await expect(page.getByTestId("record-header")).toBeVisible();
  return read;
}

/** Opens the full form with the Edit action. */
async function openForm(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(page.getByTestId("record-form")).toBeVisible();
}

const titleInput = (page: Page) => page.getByTestId("record-form").getByLabel(/^Title/);
/** The form's Title field: its label, input, error and hint. */
const titleField = (page: Page) => page.getByTestId("record-form").getByTestId("form-field")
  .filter({ has: page.locator("label", { hasText: /^Title/ }) });
const pressSave = (page: Page) => page.getByTestId("record-form").getByRole("button", { name: "Save", exact: true }).click();

/** Every request the page sends to the proving door. */
function doorCalls(page: Page): Request[] {
  const calls: Request[] = [];
  page.on("request", (request) => { if (new URL(request.url()).pathname.startsWith("/api/test/records/")) calls.push(request); });
  return calls;
}

/** After a failed save: the typed value is still in the form and nothing says "Saved". */
async function expectInputKeptAndNotSaved(page: Page, typed: string): Promise<void> {
  await expect(titleInput(page)).toHaveValue(typed);
  await expect(page.getByTestId("save-status")).not.toHaveText("Saved");
}

/** Clears the fault, reads the record again with Refresh, and checks its version and title are what was first read. */
async function expectRecordUnchanged(page: Page, request: APIRequestContext, first: ShownRecord): Promise<void> {
  await setRecordsFault(request, "none");
  // The form is open; Refresh is in the action bar beside it.
  const read = nextRead(page, firstIssue());
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  expect(await read).toEqual(first);
  expect(await appliedTitleChanges(request)).toBe(0);
}

test.beforeEach(async ({ request }) => { await resetRecords(request); });
test.afterEach(async ({ page, request }) => {
  await page.unrouteAll({ behavior: "ignoreErrors" });
  // Back to the seed after each test too: the specs that run after this one compare with the answer key.
  await resetRecords(request);
});

test.describe("TS-25 the form's fields", () => {
  test("required is said in words, the hint shows with its field, and an empty required field makes no call and takes focus", async ({ page }) => {
    await openIssue(page);
    await openForm(page);
    await expect(titleField(page).locator("label")).toHaveText("Title (Required)");
    await expect(titleField(page).getByText("A short name people will recognise.")).toBeVisible();

    const calls = doorCalls(page);
    await titleInput(page).fill("");
    await pressSave(page);
    await expect(titleField(page).getByTestId("field-error")).toHaveText("Enter title. It is required.");
    await expect(titleInput(page)).toBeFocused();
    await expect(titleInput(page)).toHaveAttribute("aria-invalid", "true");
    expect(calls).toHaveLength(0);
  });

  test("under 768 CSS pixels the fields sit in one column", async ({ page }) => {
    await page.setViewportSize({ width: 700, height: 900 });
    await openIssue(page);
    await openForm(page);
    const boxes = await page.getByTestId("record-form").getByTestId("form-field").evaluateAll((fields) =>
      fields.map((field) => field.getBoundingClientRect().left));
    expect(boxes.length).toBeGreaterThan(1);
    expect(new Set(boxes).size).toBe(1);
  });

  test("a value the store's rule refuses is shown beside its field, and nothing changes", async ({ page, request }) => {
    const first = await openIssue(page);
    await openForm(page);
    const tooLong = "t".repeat(201);
    await titleInput(page).fill(tooLong);
    await pressSave(page);
    await expect(titleField(page).getByTestId("field-error")).toHaveText("The hub could not use this title. Check it and try again.");
    await expectInputKeptAndNotSaved(page, tooLong);
    await expectRecordUnchanged(page, request, first);
  });
});

test.describe("TS-25 one change per user action", () => {
  test("a double press disables the control, which reads Saving, and the mock receives one change", async ({ page, request }) => {
    await openIssue(page);
    await openForm(page);
    await titleInput(page).fill("Saved once by a double press");
    // Hold the change's reply, so the in-flight state can be seen.
    let release: () => void = () => undefined;
    const released = new Promise<void>((resolve) => { release = resolve; });
    await page.route(DOOR_PATH, async (route) => { await released; await route.continue(); });
    const calls = doorCalls(page);

    const save = page.getByTestId("record-form").getByRole("button", { name: /^(Save|Saving)$/ });
    await save.click();
    await expect(save).toHaveText("Saving");
    await expect(save).toBeDisabled();
    // A second press on the disabled control, sent as the browser would send a fast double click.
    await save.dispatchEvent("click");
    await titleInput(page).press("Enter");
    release();

    await expect(page.getByTestId("save-status")).toHaveText("Saved");
    expect(calls).toHaveLength(1);
    expect(await appliedTitleChanges(request)).toBe(1);
  });

  test("a retry after a dropped connection carries the same Idempotency-Key and the record changes once", async ({ page, request }) => {
    await openIssue(page);
    await openForm(page);
    await titleInput(page).fill("Saved once after a dropped reply");
    const keys: string[] = [];
    let dropped = false;
    await page.route(DOOR_PATH, async (route: Route) => {
      keys.push(route.request().headers()["idempotency-key"]);
      if (dropped) return route.continue();
      // The change reaches the backend and is made; only its reply is lost on the way back.
      dropped = true;
      await route.fetch();
      await route.abort("connectionreset");
    });

    await pressSave(page);
    await expect(page.getByTestId("save-status")).toHaveText("Saved");
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
    expect(await appliedTitleChanges(request)).toBe(1);
  });

  test("success says Saved through a live region and the page shows the new value", async ({ page }) => {
    await openIssue(page);
    await openForm(page);
    await titleInput(page).fill("A title saved by the form");
    await pressSave(page);
    const status = page.getByTestId("save-status");
    await expect(status).toHaveText("Saved");
    await expect(status).toHaveAttribute("aria-live", "polite");
    await expect(page.getByTestId("record-form")).toHaveCount(0);
    await expect(page.getByTestId("record-page").getByText("A title saved by the form").first()).toBeVisible();
  });
});

test.describe("TS-25, TS-38 the records mock in each fault mode (SC-005, FR-025)", () => {
  test("throttled: the busy words, the input stays and the record is unchanged", async ({ page, request }) => {
    const first = await openIssue(page);
    await openForm(page);
    await titleInput(page).fill("Not saved while throttled");
    await setRecordsFault(request, "throttled");
    await pressSave(page);
    await expect(page.getByTestId("save-problem")).toHaveText(THROTTLED_WORDS, { timeout: 45_000 });
    await expectInputKeptAndNotSaved(page, "Not saved while throttled");
    await expectRecordUnchanged(page, request, first);
  });

  test("slow (10 s an attempt): the could-not-confirm words, and never Saved (TS-38)", async ({ page, request }) => {
    test.setTimeout(120_000);
    await openIssue(page);
    await openForm(page);
    await titleInput(page).fill("Maybe saved while slow");
    await setRecordsFault(request, "slow");
    await pressSave(page);
    const problem = page.getByTestId("save-problem");
    await expect(problem).toContainText("The hub could not confirm the change.", { timeout: 90_000 });
    await expect(problem).toContainText("Open the record again to see whether it changed before you try again.");
    await expectInputKeptAndNotSaved(page, "Maybe saved while slow");
  });

  for (const fault of ["down", "bad_data"] as const) {
    test(`${fault}: the save-context unavailable words, the input stays, the record is unchanged`, async ({ page, request }) => {
      const first = await openIssue(page);
      await openForm(page);
      await titleInput(page).fill(`Not saved while ${fault}`);
      await setRecordsFault(request, fault);
      await pressSave(page);
      await expect(page.getByTestId("save-problem")).toHaveText(UNAVAILABLE_WORDS, { timeout: 45_000 });
      await expectInputKeptAndNotSaved(page, `Not saved while ${fault}`);
      await expectRecordUnchanged(page, request, first);
    });
  }

  test("the backend does not answer: the no-answer words and the input stays", async ({ page, request }) => {
    const first = await openIssue(page);
    await openForm(page);
    await titleInput(page).fill("Not saved with no answer");
    await page.route(DOOR_PATH, (route) => route.abort("connectionrefused"));
    await pressSave(page);
    await expect(page.getByTestId("save-problem")).toHaveText(NO_ANSWER_WORDS);
    await expectInputKeptAndNotSaved(page, "Not saved with no answer");
    await page.unrouteAll();
    await expectRecordUnchanged(page, request, first);
  });
});

test.describe("TS-25 refusals the user can act on", () => {
  test("a conflict offers Reload, keeps the typed values, and saves them on the new version", async ({ page, browser, request }) => {
    await openIssue(page);
    await openForm(page);
    await titleInput(page).fill("My change");

    // Another session of the same user changes the title first, through the pencil.
    const otherContext = await browser.newContext({ ignoreHTTPSErrors: true });
    const other = await otherContext.newPage();
    await openIssue(other);
    await other.getByRole("button", { name: "Edit Title" }).click();
    await other.getByTestId("in-place-form").getByLabel(/^Title/).fill("Their change");
    await other.getByTestId("in-place-form").getByRole("button", { name: "Save", exact: true }).click();
    await expect(other.getByTestId("save-status")).toHaveText("Saved");
    await otherContext.close();

    await pressSave(page);
    const problem = page.getByTestId("save-problem");
    await expect(problem).toContainText(CONFLICT_WORDS);
    await expectInputKeptAndNotSaved(page, "My change");
    expect(await appliedTitleChanges(request)).toBe(1);

    const read = nextRead(page, firstIssue());
    await problem.getByRole("button", { name: "Reload", exact: true }).click();
    expect((await read).title).toBe("Their change");
    await expect(titleInput(page)).toHaveValue("My change");
    await pressSave(page);
    await expect(page.getByTestId("save-status")).toHaveText("Saved");
    expect(await appliedTitleChanges(request)).toBe(2);
  });

  test("a save after the session ended shows F-004's sign-in words and 'Your change was not saved.', with the input kept", async ({ page, request }) => {
    await openIssue(page);
    await openForm(page);
    await titleInput(page).fill("Not saved after the session ended");
    // The backend's answer to a token it no longer accepts (F-004): 401 not_signed_in.
    await page.route(DOOR_PATH, (route) => route.fulfill({
      status: 401,
      contentType: "application/problem+json",
      body: JSON.stringify({ type: "urn:srih:problem:not_signed_in", title: "Not signed in", status: 401 }),
    }));
    await pressSave(page);
    const problem = page.getByTestId("save-problem");
    await expect(problem).toContainText(SIGN_IN_WORDS);
    await expect(problem).toContainText("Your change was not saved.");
    await expectInputKeptAndNotSaved(page, "Not saved after the session ended");
    // The app has dropped its sign-in on the 401 (F-004, threat T-13), so this page cannot read the record again until
    // the user signs in; the mock's log shows the change never reached the store.
    expect(await appliedTitleChanges(request)).toBe(0);
  });

  test("several calls with one failing show each result, and Try again repeats only the failed call", async ({ page }) => {
    await openIssue(page);
    await openForm(page);
    await titleInput(page).fill("Title saved first");
    await page.getByTestId("record-form").getByLabel(/^State of play/).fill("State of play saved on the second try");
    const sentFields: string[] = [];
    let failedOnce = false;
    await page.route(DOOR_PATH, async (route) => {
      const field = (route.request().postDataJSON() as { field: string }).field;
      sentFields.push(field);
      if (field === "stateOfPlay" && !failedOnce) {
        failedOnce = true;
        return route.fulfill({ status: 503, contentType: "application/problem+json", body: JSON.stringify({ type: "urn:srih:problem:unavailable", title: "Unavailable", status: 503 }) });
      }
      return route.continue();
    });

    await pressSave(page);
    const results = page.getByTestId("multi-call-results");
    await expect(results).toContainText("1 of 2 changes were saved. 1 were not.");
    await expect(results.locator("[data-state='saved']")).toHaveText("Title: Saved.");
    await expect(results.locator("[data-state='failed']")).toHaveText(`State of play: Not saved. ${UNAVAILABLE_WORDS}`);
    await expect(page.getByTestId("save-status")).not.toHaveText("Saved");

    await results.getByRole("button", { name: "Try again", exact: true }).click();
    await expect(page.getByTestId("save-status")).toHaveText("Saved");
    expect(sentFields).toEqual(["title", "stateOfPlay", "stateOfPlay"]);
  });
});

test.describe("TS-25 in-place edit (Story 4 scenario 11)", () => {
  test("the pencil makes a field editable in place; Cancel restores the shown value and makes no call", async ({ page }) => {
    const first = await openIssue(page);
    const calls = doorCalls(page);
    await page.getByRole("button", { name: "Edit Title" }).click();
    const inPlace = page.getByTestId("in-place-form");
    await expect(inPlace.getByRole("button", { name: "Save", exact: true })).toBeVisible();
    await inPlace.getByLabel(/^Title/).fill("Typed and then cancelled");
    await inPlace.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(inPlace).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Edit Title" })).toBeFocused();
    await expect(page.getByTestId("summary-column-key-details").getByText(first.title, { exact: true })).toBeVisible();
    expect(calls).toHaveLength(0);
  });

  test("the pencil's Save changes the one field and says Saved", async ({ page, request }) => {
    await openIssue(page);
    await page.getByRole("button", { name: "Edit Title" }).click();
    const inPlace = page.getByTestId("in-place-form");
    await inPlace.getByLabel(/^Title/).fill("Changed in place");
    await inPlace.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByTestId("save-status")).toHaveText("Saved");
    await expect(page.getByTestId("summary-column-key-details").getByText("Changed in place", { exact: true })).toBeVisible();
    expect(await appliedTitleChanges(request)).toBe(1);
  });

  test("after a save that worked, a second in-place save while throttled clears Saved and never shows it (B5, FR-025)", async ({ page, request }) => {
    await openIssue(page);
    await page.getByRole("button", { name: "Edit Title" }).click();
    await page.getByTestId("in-place-form").getByLabel(/^Title/).fill("Saved first");
    await page.getByTestId("in-place-form").getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByTestId("save-status")).toHaveText("Saved");

    await setRecordsFault(request, "throttled");
    await page.getByRole("button", { name: "Edit Title" }).click();
    const inPlace = page.getByTestId("in-place-form");
    await inPlace.getByLabel(/^Title/).fill("Not saved while throttled");
    await inPlace.getByRole("button", { name: "Save", exact: true }).click();
    await expect(inPlace.getByTestId("save-problem")).toHaveText(THROTTLED_WORDS, { timeout: 45_000 });
    await expect(page.getByTestId("save-status")).not.toHaveText("Saved");
    await expect(inPlace.getByLabel(/^Title/)).toHaveValue("Not saved while throttled");
    expect(await appliedTitleChanges(request)).toBe(1);
  });
});
