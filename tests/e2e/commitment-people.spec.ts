// F-021 T038 (FR-005, FR-006, FR-025, FR-030): the commitment page's people in the browser. A user who may update opens the owner
// dialog and the consulted-and-informed dialog, saves and sees the new names; a refused name shows the one plain message, which
// says who can own or be named and not whether a person exists. A person is linked with a role of their side and the link ended.
// Written after the screens (the earlier runs built the doors first), so it was not seen to fail first; see the notes.
import { expect, test } from "@playwright/test";
import { resetRecords } from "./framework-support";
import { laidCommitment, NETWORK_OWNER_NAME, openAs } from "./commitment-support";

test.use({ viewport: { width: 1280, height: 900 } });
test.afterEach(async ({ request }) => { await resetRecords(request); });

const pageOf = (caseId: string) => `/my-commitments/${laidCommitment(caseId).id}`;
const RETAIL_PERSON_NAME = "Synth InternalRET";

test("fr_023 the page shows four facts, its details, people, source and history", async ({ page }) => {
  await openAs(page, "lead", pageOf("COM-OWN-ENGAGER"));
  const header = page.getByTestId("work-highlights");
  await expect(header).toBeVisible();
  await expect(header.getByTestId("highlight-fact")).toHaveCount(4);
  await expect(page.getByTestId("commitment-details-card")).toBeVisible();
  await expect(page.getByTestId("commitment-people-card")).toBeVisible();
  await expect(page.getByTestId("commitment-source-card")).toBeVisible();
  await expect(page.getByTestId("commitment-history-card")).toBeVisible();
});

test("fr_005 the owner dialog saves a new owner, who then shows on the page", async ({ page }) => {
  await openAs(page, "lead", pageOf("COM-OWN-ENGAGER"));
  await page.getByRole("button", { name: "Change owner" }).click();
  const picker = page.getByTestId("owner-picker");
  await picker.getByRole("option").first().waitFor();
  await picker.getByRole("option", { name: new RegExp(NETWORK_OWNER_NAME) }).click();
  await picker.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByTestId("commitment-owner")).toHaveText(NETWORK_OWNER_NAME);
  await expect(page.getByTestId("commitment-outcome")).toContainText("Owner changed.");
});

test("fr_005 a person who may not own it is refused with words that say who can, and the owner is kept", async ({ page }) => {
  await openAs(page, "lead", pageOf("COM-OWN-ENGAGER"));
  const before = await page.getByTestId("commitment-owner").textContent();
  await page.getByRole("button", { name: "Change owner" }).click();
  const picker = page.getByTestId("owner-picker");
  await picker.getByRole("option").first().waitFor();
  await picker.getByRole("option", { name: new RegExp(RETAIL_PERSON_NAME) }).click();
  await picker.getByRole("button", { name: "Save", exact: true }).click();
  await expect(picker.getByTestId("owner-problem")).toContainText("can't own this commitment");
  await expect(picker.getByTestId("owner-problem")).not.toContainText(RETAIL_PERSON_NAME);
  await picker.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByTestId("commitment-owner")).toHaveText(before!);
});

test("fr_006 the consulted-and-informed dialog saves, and a name that may not be named is refused naming the list", async ({ page }) => {
  await openAs(page, "lead", pageOf("COM-OWN-ENGAGER"));
  await page.getByRole("button", { name: "Consulted and informed" }).click();
  const dialog = page.getByTestId("commitment-names-dialog");
  await dialog.getByRole("button", { name: "Add informed" }).click();
  const picker = page.getByTestId("owner-picker");
  await picker.getByRole("option").first().waitFor();
  await picker.getByRole("option", { name: new RegExp(NETWORK_OWNER_NAME) }).click();
  await picker.getByRole("button", { name: "Save", exact: true }).click();
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByTestId("commitment-informed-list")).toContainText(NETWORK_OWNER_NAME);

  await page.getByRole("button", { name: "Consulted and informed" }).click();
  await dialog.getByRole("button", { name: "Add consulted" }).click();
  await picker.getByRole("option").first().waitFor();
  await picker.getByRole("option", { name: new RegExp(RETAIL_PERSON_NAME) }).click();
  await picker.getByRole("button", { name: "Save", exact: true }).click();
  await dialog.getByRole("button", { name: "Save", exact: true }).click();
  await expect(dialog.getByTestId("save-problem")).toContainText("can't be named");
  await expect(dialog.getByTestId("save-problem")).not.toContainText(RETAIL_PERSON_NAME);
});

test("fr_025 a person is linked with a role of their side, and the link can be ended", async ({ page }) => {
  await openAs(page, "lead", pageOf("COM-OWN-ENGAGER"));
  await page.getByRole("button", { name: "Link a person" }).click();
  const dialog = page.getByTestId("commitment-add-person-dialog");
  await dialog.getByLabel("Search people").fill("Synth");
  await dialog.getByRole("button", { name: "Search" }).click();
  await dialog.getByRole("option").first().click();
  await dialog.getByLabel("Role on this commitment").selectOption({ index: 1 });
  await dialog.getByRole("button", { name: "Link person" }).click();
  await expect(page.getByTestId("commitment-linked-person")).toHaveCount(1);
  await page.getByRole("button", { name: /^End link with/ }).click();
  await expect(page.getByTestId("commitment-linked-person")).toHaveCount(0);
});

test("fs_acc_02 a user who may not update sees none of the change buttons", async ({ page }) => {
  await openAs(page, "execFull", pageOf("COM-DUE-P8"));
  await expect(page.getByTestId("commitment-page")).toBeVisible();
  for (const name of ["Change owner", "Consulted and informed", "Link a person", "Mark as done", "Edit"]) {
    await expect(page.getByRole("button", { name })).toHaveCount(0);
  }
});
