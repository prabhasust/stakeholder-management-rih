// F-023 T042 (TS-25; FR-001, FR-003, FR-008, FR-022, FR-024): creating and editing a risk in the started web app.
import { expect, test, type Page } from "@playwright/test";
import { resetRecords, setRecordsFault, type RecordsFault } from "./framework-support";
import { openAs, packRisk, riskPack, riskPage } from "./risk-support";

test.use({ viewport: { width: 1280, height: 900 } });
test.afterEach(async ({ request }) => {
  await setRecordsFault(request, "none");
  await resetRecords(request);
});

const activeCategory = () => riskPack().categories.find((category) => category.parentId !== null && category.active)!;
const form = (page: Page) => page.getByTestId("risk-form");

async function fillNewRisk(page: Page, title: string): Promise<void> {
  const fields = form(page);
  await fields.getByLabel(/^Title/).fill(title);
  await fields.getByLabel(/^Category/).selectOption(activeCategory().id);
  await fields.getByLabel(/^Likelihood/).selectOption("4");
  await fields.getByLabel(/^Consequence/).selectOption("5");
  await fields.getByRole("button", { name: "Choose owner" }).click();
  const picker = page.getByTestId("owner-picker");
  await picker.getByRole("option").first().waitFor();
  await picker.getByRole("option", { name: new RegExp(ownerName()) }).click();
  await picker.getByRole("button", { name: "Save", exact: true }).click();
  await fields.getByLabel(/^Team/).selectOption("network");
}

// The picker lists the pack's internal people who are paired with a hub account: one per team (hub-records.ts). The
// Network one may own a Network risk; the Retail-facing one may not.
const ownerName = () => "Synth InternalNET";
const OTHER_TEAM_PERSON = "Synth InternalRET";

test("fr_001 a new risk is saved and its page shows rating, band, status, owner and escalation", async ({ page }) => {
  await openAs(page, "lead", "/risks/new");
  await fillNewRisk(page, "Briefing dates may move again");
  // The rating is shown as the two choices are made, and is never something to type into.
  await expect(form(page).getByTestId("risk-rating-preview")).toContainText("20");
  await expect(form(page).getByRole("spinbutton")).toHaveCount(0);
  await expect(form(page).getByRole("textbox", { name: /rating/i })).toHaveCount(0);
  await form(page).getByRole("button", { name: "Save", exact: true }).click();

  const view = await riskPage(page);
  await expect(view.getByTestId("record-name")).toContainText("Briefing dates may move again");
  const highlights = view.getByTestId("risk-highlights");
  await expect(highlights).toContainText("Risk");
  await expect(highlights).toContainText("20");
  await expect(highlights).toContainText("High");
  await expect(highlights).toContainText("Open");
  await expect(highlights).toContainText(ownerName());
  await expect(highlights).toContainText("Not escalated");
  await expect(view.getByTestId("risk-actions-card")).toContainText("None yet.");
});

test("fr_003 editing changes the rating, and Team and Sensitivity are asked on create only", async ({ page }) => {
  const risk = packRisk("RSK-READY");
  await openAs(page, "lead", `/risks/${risk.id}/edit`);
  await expect(form(page).getByLabel(/^Title/)).toHaveValue(risk.title);
  await expect(form(page).getByLabel(/^Team/)).toHaveCount(0);
  await expect(form(page).getByLabel(/^Sensitivity/)).toHaveCount(0);
  await form(page).getByLabel(/^Likelihood/).selectOption("1");
  await form(page).getByRole("button", { name: "Save", exact: true }).click();
  const view = await riskPage(page);
  await expect(view.getByTestId("risk-highlights")).toContainText(String(risk.consequence));
});

test("fr_024 an empty required field and a refused value are named beside the field, keeping the input", async ({ page }) => {
  await openAs(page, "lead", "/risks/new");
  await form(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect(form(page).getByTestId("field-error").first()).toContainText("Enter a title.");
  await expect(form(page).getByLabel(/^Title/)).toBeFocused();

  // An owner of the other team cannot own a Network risk: the message sits by the owner and the title is kept.
  await fillNewRisk(page, "Kept after a refusal");
  await form(page).getByRole("button", { name: "Change owner" }).click();
  const picker = page.getByTestId("owner-picker");
  await picker.getByRole("option", { name: new RegExp(OTHER_TEAM_PERSON) }).click();
  await picker.getByRole("button", { name: "Save", exact: true }).click();
  await form(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect(form(page)).toContainText("This person can't own this risk.");
  await expect(form(page).getByLabel(/^Title/)).toHaveValue("Kept after a refusal");
});

test("fr_024 text over the limit is named beside its field with what to do, and is kept", async ({ page }) => {
  await openAs(page, "lead", `/risks/${packRisk("RSK-READY").id}/edit`);
  const fields = form(page);
  const save = fields.getByRole("button", { name: "Save", exact: true });
  await fields.getByLabel(/^Title/).fill("t".repeat(201));
  await fields.getByLabel(/^Description/).fill("d".repeat(4001));
  await fields.getByLabel(/^Actions/).fill("a".repeat(4001));
  await save.click();
  await expect(fields.getByTestId("field-error")).toHaveText([
    "The title can be up to 200 characters. Shorten it.",
    "The description can be up to 4,000 characters. Shorten it.",
    "The actions can be up to 4,000 characters. Shorten it.",
  ]);
  await expect(fields.getByLabel(/^Title/)).toBeFocused();
  await expect(fields.getByLabel(/^Title/)).toHaveValue("t".repeat(201));

  // With the title shortened, the next field at fault takes focus; at the limit exactly, the save goes through.
  await fields.getByLabel(/^Title/).fill("t".repeat(200));
  await save.click();
  await expect(fields.getByLabel(/^Description/)).toBeFocused();
  await fields.getByLabel(/^Description/).fill("d".repeat(4000));
  await fields.getByLabel(/^Actions/).fill("a".repeat(4000));
  await save.click();
  await expect((await riskPage(page)).getByTestId("record-name")).toContainText("t".repeat(200));
});

test("fr_030 description and actions each have space above their label", async ({ page }) => {
  await openAs(page, "lead", "/risks/new");
  const boxOf = async (label: RegExp) => (await form(page).getByLabel(label).boundingBox())!;
  const labelTop = async (words: string) => (await form(page).getByText(words, { exact: true }).boundingBox())!.y;
  const title = await boxOf(/^Title/);
  const description = await boxOf(/^Description/);
  expect(await labelTop("Description") - (title.y + title.height)).toBeGreaterThanOrEqual(12);
  expect(await labelTop("Actions") - (description.y + description.height)).toBeGreaterThanOrEqual(12);
});

test("fr_022 the category choice offers active categories only", async ({ page }) => {
  await openAs(page, "lead", "/risks/new");
  const options = form(page).getByLabel(/^Category/).locator("option");
  const active = riskPack().categories.filter((category) => category.parentId !== null && category.active).map((category) => category.name);
  await expect(options).toHaveCount(active.length + 1);
  for (const name of active) await expect(options.filter({ hasText: name })).toHaveCount(1);
});

for (const [fault, words] of [
  ["down", "The hub could not save this change. Nothing was changed. Try again."],
  ["bad_data", "The hub could not save this change. Nothing was changed. Try again."],
  ["throttled", "The hub is busy right now. Your change was not saved. Try again in a minute."],
  ["slow", "The hub could not confirm the change."],
] as ReadonlyArray<[RecordsFault, string]>) {
  test(`ts_25 with the store ${fault} the form says so and keeps what was typed`, async ({ page, request }) => {
    await openAs(page, "lead", "/risks/new");
    await fillNewRisk(page, "Typed before the fault");
    await setRecordsFault(request, fault);
    await form(page).getByRole("button", { name: "Save", exact: true }).click();
    await expect(form(page).getByTestId("save-problem")).toContainText(words, { timeout: 30_000 });
    await expect(form(page).getByLabel(/^Title/)).toHaveValue("Typed before the fault");
  });
}

test("ts_25 with duplicate replies one risk is saved", async ({ page, request }) => {
  await openAs(page, "lead", "/risks/new");
  await fillNewRisk(page, "Saved only once");
  await setRecordsFault(request, "duplicate");
  await form(page).getByRole("button", { name: "Save", exact: true }).click();
  await expect((await riskPage(page)).getByTestId("record-name")).toContainText("Saved only once");
});

test("fr_004 with no matrix the form says the matrix is not set up", async ({ page }) => {
  // The pack always holds a matrix, so the settings reply is answered here as a store without one would be.
  await page.route("**/api/v1/risks/settings", async (route) => {
    const reply = await route.fetch();
    await route.fulfill({ response: reply, json: { ...await reply.json(), matrix: null, matrixVersion: null } });
  });
  await openAs(page, "lead", "/risks/new");
  await expect(form(page)).toContainText("The risk matrix is not set up yet. An administrator sets it.");
});
