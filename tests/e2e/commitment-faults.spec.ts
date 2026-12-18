// F-021 T033 (TS-32; FR-034, NFR-UX-10, NFR-AVL-12): saving a new commitment on the form while the records store is down, slow,
// throttled, sending bad data or sending duplicates. The words are those of UI-06; the typed input stays and nothing is half saved.
// Written first and seen to fail: it passes only once T032 builds the form.
import { expect, test } from "@playwright/test";
import { resetRecords, setRecordsFault, type RecordsFault } from "./framework-support";
import { commitmentForm, fillNewCommitment, openAs } from "./commitment-support";

test.use({ viewport: { width: 1280, height: 900 } });
test.afterEach(async ({ request }) => {
  await setRecordsFault(request, "none");
  await resetRecords(request);
});

const save = (page: Parameters<typeof commitmentForm>[0]) => commitmentForm(page).getByRole("button", { name: "Save", exact: true });

for (const [fault, words] of [
  ["down", "The hub could not save this change. Nothing was changed. Try again."],
  ["bad_data", "The hub could not save this change. Nothing was changed. Try again."],
  ["throttled", "The hub is busy right now. Your change was not saved. Try again in a minute."],
  ["slow", "The hub could not confirm the change."],
] as ReadonlyArray<[RecordsFault, string]>) {
  test(`ts_32 with the store ${fault} the form says so, keeps what was typed and saves nothing`, async ({ page, request }) => {
    await openAs(page, "lead", "/my-commitments/new");
    await fillNewCommitment(page, "Typed before the fault");
    await setRecordsFault(request, fault);
    await save(page).click();
    await expect(commitmentForm(page).getByTestId("save-problem")).toContainText(words, { timeout: 30_000 });
    await expect(commitmentForm(page).getByLabel(/^Title/)).toHaveValue("Typed before the fault");
    await expect(commitmentForm(page).getByLabel(/^Due date/)).toHaveValue("2027-03-15");
    // Still on the form: the save did not move the page on.
    await expect(page).toHaveURL(/\/my-commitments\/new$/);
  });
}

test("ts_32 with duplicate replies one commitment is saved and the page moves on to it", async ({ page, request }) => {
  await openAs(page, "lead", "/my-commitments/new");
  await fillNewCommitment(page, "Saved only once");
  await setRecordsFault(request, "duplicate");
  await save(page).click();
  await expect(page).toHaveURL(/\/my-commitments\/[0-9a-f-]{36}$/);
});

test("fr_001 an empty required field is named beside the field, the first one takes focus, and nothing is sent", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments/new");
  let sent = 0;
  await page.route("**/api/v1/commitments", (route) => { if (route.request().method() === "POST") sent += 1; return route.continue(); });
  await save(page).click();
  await expect(commitmentForm(page).getByTestId("field-error").first()).toContainText("Enter a title.");
  await expect(commitmentForm(page).getByLabel(/^Title/)).toBeFocused();
  expect(sent).toBe(0);
});
