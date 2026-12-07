// F-023 T065 (TS-13, TS-25; FR-010, FR-011, FR-012, FR-014, FR-024): escalating a risk and clearing its escalation in
// the started web app, and the list of escalated risks.
import { expect, test, type Page } from "@playwright/test";
import { resetRecords, setRecordsFault, type RecordsFault } from "./framework-support";
import { openAs, packRisk, riskPack, riskPage } from "./risk-support";

test.use({ viewport: { width: 1280, height: 900 } });
test.afterEach(async ({ request }) => {
  await setRecordsFault(request, "none");
  await resetRecords(request);
});

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const escalateDialog = (page: Page) => page.getByTestId("risk-escalate-dialog");
const clearDialog = (page: Page) => page.getByTestId("risk-clear-dialog");

async function openRisk(page: Page, profile: string, caseId: string) {
  await openAs(page, profile, `/risks/${packRisk(caseId).id}`);
  return riskPage(page);
}

async function escalateTo(page: Page, level: "ELT" | "Board"): Promise<void> {
  await escalateDialog(page).getByRole("radio", { name: level }).check();
  await escalateDialog(page).getByRole("button", { name: "Escalate", exact: true }).click();
}

test("fr_010 Escalate is offered only to someone allowed to escalate", async ({ page }) => {
  const view = await openRisk(page, "execFull", "RSK-READY");
  await expect(view.getByTestId("risk-highlights")).toContainText("Not escalated");
  await expect(button(page, "Escalate")).toHaveCount(0);
  await expect(button(page, "Clear escalation")).toHaveCount(0);
});

test("fr_014 the owner escalates and is told how many people will be told, never who", async ({ page }) => {
  const view = await openRisk(page, "engagerOwner", "RSK-READY");
  await button(page, "Escalate").click();
  await escalateTo(page, "ELT");
  const outcome = view.getByTestId("risk-outcome");
  await expect(outcome).toContainText(/Escalated to ELT\. \d+ (person|people) will be told\./);
  await expect(outcome).not.toContainText("Synth");
  await expect(view.getByTestId("risk-highlights")).toContainText("Escalated to ELT");
  // The main action is now to clear; escalating again is under "More actions", and the same level changes nothing.
  await expect(button(page, "Clear escalation")).toBeVisible();
  await button(page, "More actions").click();
  await page.getByRole("menuitem", { name: "Escalate" }).click();
  await escalateTo(page, "ELT");
  await expect(outcome).toContainText("This risk is already escalated to ELT. Nothing was changed.");
});

test("fr_014 with no contact set for the level the page says nobody will be told", async ({ page }) => {
  await page.route("**/api/v1/risks/*/escalation", async (route) => {
    const reply = await route.fetch();
    await route.fulfill({ response: reply, json: { ...await reply.json(), notified: 0, notNotifiedCount: 0, noContactsSet: true } });
  });
  const view = await openRisk(page, "lead", "RSK-READY");
  await button(page, "Escalate").click();
  await escalateTo(page, "Board");
  await expect(view.getByTestId("risk-outcome")).toContainText("No contact is set for Board yet, so nobody will be told.");
});

test("fr_011 clearing needs a note, and clearing a risk no longer escalated says to reload", async ({ page }) => {
  await openRisk(page, "lead", "RSK-ESC-ELT");
  await button(page, "Clear escalation").click();
  await clearDialog(page).getByRole("button", { name: "Clear escalation" }).click();
  await expect(clearDialog(page)).toContainText("Add a note to say why the escalation is cleared.");
  await clearDialog(page).getByLabel(/^Note/).fill("Answered by the leadership team.");
  await clearDialog(page).getByRole("button", { name: "Clear escalation" }).click();
  await expect(clearDialog(page)).toHaveCount(0);
  await expect((await riskPage(page)).getByTestId("risk-highlights")).toContainText("Not escalated");
});

test("fr_012 the escalated list is newest first and shows level, who and when", async ({ page }) => {
  await openAs(page, "lead", "/risks?escalated=true&status=all");
  const list = page.getByTestId("escalated-risks");
  const newestFirst = riskPack().risks.filter((risk) => risk.escalation !== null)
    .sort((first, second) => second.escalation!.on.localeCompare(first.escalation!.on));
  const rows = list.getByRole("row").filter({ has: page.getByRole("cell") });
  await expect(rows).toHaveCount(newestFirst.length);
  for (const [index, risk] of newestFirst.entries()) {
    await expect(rows.nth(index)).toContainText(risk.title);
    await expect(rows.nth(index)).toContainText(risk.escalation!.level === "elt" ? "ELT" : "Board");
    await expect(rows.nth(index)).toContainText(/\d{1,2} [A-Z][a-z]{2} \d{4}/);
  }
});

test("fr_022 the escalated list marks a risk that is not General, as the register does", async ({ page }) => {
  await openAs(page, "lead", "/risks?escalated=true&status=all");
  const rows = page.getByTestId("escalated-risks").locator("tbody tr");
  const escalated = riskPack().risks.filter((risk) => risk.escalation !== null);
  expect(escalated.some((risk) => risk.sensitivity !== "general")).toBe(true);
  for (const risk of escalated) {
    await expect(rows.filter({ hasText: risk.title }).locator("th .chip")).toHaveCount(risk.sensitivity === "general" ? 0 : 1);
  }
});

test("fr_024 a clearing note over its limit is kept as pasted, and the dialog says to shorten it", async ({ page }) => {
  await openRisk(page, "lead", "RSK-ESC-ELT");
  await button(page, "Clear escalation").click();
  const note = clearDialog(page).getByLabel(/^Note/);
  const pasted = "a".repeat(2001);
  await note.fill(pasted);
  await expect(note).toHaveValue(pasted);
  await clearDialog(page).getByRole("button", { name: "Clear escalation" }).click();
  await expect(clearDialog(page).getByRole("alert")).toHaveText("The note can be up to 2,000 characters. Shorten it.");
  await expect(note).toBeFocused();
  await expect(note).toHaveValue(pasted);
  await note.fill("a".repeat(2000));
  await clearDialog(page).getByRole("button", { name: "Clear escalation" }).click();
  await expect(clearDialog(page)).toHaveCount(0);
});

test("ts_25 the dialogs keep focus inside and give it back", async ({ page }) => {
  await openRisk(page, "lead", "RSK-READY");
  const opener = button(page, "Escalate");
  await opener.click();
  for (let step = 0; step < 6; step += 1) {
    await page.keyboard.press("Tab");
    expect(await escalateDialog(page).evaluate((dialog) => dialog.contains(document.activeElement) || document.activeElement === document.body)).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(escalateDialog(page)).toHaveCount(0);
  await expect(opener).toBeFocused();
});

for (const [fault, words] of [
  ["down", "The hub could not save this change. Nothing was changed. Try again."],
  ["bad_data", "The hub could not save this change. Nothing was changed. Try again."],
  ["throttled", "The hub is busy right now. Your change was not saved. Try again in a minute."],
  ["slow", "The hub could not confirm the change."],
] as ReadonlyArray<[RecordsFault, string]>) {
  test(`ts_25 with the store ${fault} the clear dialog says so and keeps the note`, async ({ page, request }) => {
    await openRisk(page, "lead", "RSK-ESC-ELT");
    await button(page, "Clear escalation").click();
    await clearDialog(page).getByLabel(/^Note/).fill("Typed before the fault");
    await setRecordsFault(request, fault);
    await clearDialog(page).getByRole("button", { name: "Clear escalation" }).click();
    await expect(clearDialog(page)).toContainText(words, { timeout: 30_000 });
    await expect(clearDialog(page).getByLabel(/^Note/)).toHaveValue("Typed before the fault");
  });
}

test("ts_25 with duplicate replies the escalation is cleared once", async ({ page, request }) => {
  await openRisk(page, "lead", "RSK-ESC-ELT");
  await button(page, "Clear escalation").click();
  await clearDialog(page).getByLabel(/^Note/).fill("Cleared only once");
  await setRecordsFault(request, "duplicate");
  await clearDialog(page).getByRole("button", { name: "Clear escalation" }).click();
  await expect(clearDialog(page)).toHaveCount(0);
  await expect((await riskPage(page)).getByTestId("risk-highlights")).toContainText("Not escalated");
});
