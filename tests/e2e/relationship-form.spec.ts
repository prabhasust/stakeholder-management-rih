// F-025 T043 (TS-21 form part, TS-26 browser part; FR-005, FR-022, BRU-14, NFR-UX-10; Story 1 sc. 2, 8): the assessment dialog in the
// started web app. M-01 at the top; each field error shows its M-03 words and keeps every entry; a refusal shows M-02; throttled,
// down, slow and unknown outcomes show F-013's words and keep every entry; status and sentiment are choices with icon and word;
// one column under 768 px. The refusals and faults are put in the way of the form's own request with `page.route`, so the screen
// is checked on what it does with each answer; the backend's own answers are tested at its doors.
import { expect, test, type Page } from "@playwright/test";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";
import { openAs, pageOfCase, recorderOf } from "./relationship-support";

test.use({ viewport: { width: 1280, height: 900 } });

const CASE = "ASM-OWN-PRIMARY";
/**
 * The status the form saves. Not "Cooling": F-034 retired it in the pack (DEC-F034-10), so the store refuses it on a new
 * assessment (RS-07). "At risk" is active and differs from the case's current status (Steady), so the saved pill shows the change.
 */
const STATUS_WORD = "At risk";
const form = (page: Page) => page.getByTestId("assessment-form");
const POST = "**/api/v1/relationships/people/*/assessments";

async function openForm(page: Page): Promise<void> {
  await openAs(page, recorderOf(CASE), pageOfCase(CASE));
  await page.getByRole("button", { name: "Record an assessment" }).click();
  await expect(form(page)).toBeVisible();
}

async function fillRequired(page: Page): Promise<void> {
  await form(page).getByTestId("field-relationshipStatus").getByLabel(STATUS_WORD).check();
  for (const field of ["power", "proximity", "interest", "urgency"]) await form(page).getByTestId(`field-${field}`).getByLabel("3", { exact: true }).check();
  await form(page).getByRole("textbox", { name: "Comment" }).fill("Spoke at the working group.");
}

async function expectEntriesKept(page: Page): Promise<void> {
  await expect(form(page).getByTestId("field-relationshipStatus").getByLabel(STATUS_WORD)).toBeChecked();
  await expect(form(page).getByTestId("field-power").getByLabel("3", { exact: true })).toBeChecked();
  await expect(form(page).getByRole("textbox", { name: "Comment" })).toHaveValue("Spoke at the working group.");
}

const problem = (kind: string, status: number, field?: string) => ({
  status, contentType: "application/problem+json",
  body: JSON.stringify({ type: `urn:srih:problem:${kind}`, title: "x", status, requestId: "11111111-1111-4111-8111-111111111111", ...(field ? { field } : {}) }),
});

test("fr_005 the reminder M-01 is the first thing in the form", async ({ page }) => {
  await openForm(page);
  await expect(form(page).locator("form > *").first()).toHaveText(RELATIONSHIP_WORDS.M01);
});

test("fr_001 status and sentiment are choices with icon and word, scores are 1 to 5, and no score or date is asked", async ({ page }) => {
  await openForm(page);
  // F-034 FR-005: only the active values of the status-rating list; the pack retires Cooling (DEC-F034-10).
  for (const word of ["Strong", "Steady", "At risk"]) {
    const choice = form(page).getByTestId("field-relationshipStatus").locator("label", { hasText: word });
    await expect(choice).toBeVisible();
    await expect(choice.locator("svg")).toHaveCount(1);
  }
  await expect(form(page).getByTestId("field-relationshipStatus").getByRole("radio")).toHaveCount(3);
  await expect(form(page).getByTestId("field-relationshipStatus")).not.toContainText("Cooling");
  for (const word of ["Positive", "Neutral", "Negative", "Not recorded"]) await expect(form(page).getByTestId("field-sentiment").locator("label", { hasText: word })).toBeVisible();
  await expect(form(page).getByTestId("field-power").getByRole("radio")).toHaveCount(5);
  await expect(form(page)).not.toContainText(/priority score|assessed by|assessed on/i);
  await expect(form(page).getByTestId("comment-count")).toHaveText("0 of 4,000");
});

test("fr_022 saving with nothing chosen shows M-03 for the first field and keeps the entries", async ({ page }) => {
  await openForm(page);
  await form(page).getByRole("button", { name: "Save assessment" }).click();
  await expect(form(page).getByTestId("save-problem")).toContainText("Choose a relationship status.");
  await expect(form(page).getByTestId("save-problem")).toContainText("Nothing was saved; your entries are kept.");
});

test("fr_022 a field the backend refuses shows its M-03 words and keeps every entry", async ({ page }) => {
  await openForm(page);
  await fillRequired(page);
  await page.route(POST, (route) => route.fulfill(problem("bad_request", 400, "power")));
  await form(page).getByRole("button", { name: "Save assessment" }).click();
  await expect(form(page).getByTestId("save-problem")).toContainText("Choose a number from 1 to 5 for power.");
  await expectEntriesKept(page);
});

test("fr_001 a refusal for someone who does not own the stakeholder shows M-02 and keeps every entry", async ({ page }) => {
  await openForm(page);
  await fillRequired(page);
  await page.route(POST, (route) => route.fulfill(problem("not_allowed", 403)));
  await form(page).getByRole("button", { name: "Save assessment" }).click();
  await expect(form(page).getByTestId("save-problem")).toHaveText(RELATIONSHIP_WORDS.M02);
  await expectEntriesKept(page);
});

for (const [name, answer, words] of [
  ["throttled", problem("throttled", 429), "The hub is busy right now."],
  ["down", problem("unavailable", 503), "The hub could not save this change."],
  ["outcome unknown", problem("outcome_unknown", 504), "The hub could not confirm the change."],
] as const) {
  test(`nfr_ux_10 ${name} shows F-013's words and keeps every entry`, async ({ page }) => {
    await openForm(page);
    await fillRequired(page);
    await page.route(POST, (route) => route.fulfill(answer));
    await form(page).getByRole("button", { name: "Save assessment" }).click();
    await expect(form(page).getByTestId("save-problem")).toContainText(words);
    await expectEntriesKept(page);
  });
}

test("nfr_ux_10 a slow save shows Saving, and the entries are kept while it waits", async ({ page }) => {
  await openForm(page);
  await fillRequired(page);
  await page.route(POST, async (route) => { await new Promise((resolve) => setTimeout(resolve, 1500)); await route.continue(); });
  await form(page).getByRole("button", { name: "Save assessment" }).click();
  await expect(form(page).getByRole("button", { name: "Saving" })).toBeDisabled();
  await expectEntriesKept(page);
});

test("fr_001 a good save closes the form and the page says Assessment saved.", async ({ page }) => {
  await openForm(page);
  await fillRequired(page);
  await form(page).getByRole("button", { name: "Save assessment" }).click();
  await expect(form(page)).toHaveCount(0);
  await expect(page.getByText(RELATIONSHIP_WORDS.saved)).toBeVisible();
  await expect(page.getByTestId("relationship-status-pill").first()).toContainText(STATUS_WORD);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("nfr_ux_06 the form is one column: every field starts at the same left edge", async ({ page }) => {
    await openForm(page);
    const lefts = await form(page).locator("fieldset, .assessment-comment").evaluateAll((parts) => parts.map((part) => Math.round(part.getBoundingClientRect().left)));
    expect(new Set(lefts).size).toBe(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  });
});
