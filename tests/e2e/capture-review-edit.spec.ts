// F-018 T047 (TS-20; FR-015, FR-030): everything proposed can be changed, nothing is chosen for the user beyond their
// one team, edits stay in the page until "Confirm and save", and a failed confirm keeps them.
import { expect, test, type Page } from "@playwright/test";
import { offerNoMeetings, saveEmail, signInAsCaptureUser, userOf } from "./capture-support";
import { moveTo, resetRecords, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(async ({ request }) => resetRecords(request));

const LETTER = "CAP-C01-letter-from-known-stakeholder";

async function openSaved(page: Page, caseId = LETTER): Promise<void> {
  const authorization = await signInAsCaptureUser(page, userOf(caseId));
  const itemId = await saveEmail(page, authorization, caseId);
  await moveTo(page, `/capture-inbox/${itemId}`);
  await expect(page.getByRole("region", { name: "Review record" })).toBeVisible();
}

/** Adds one of our own people and gives everybody a role, so the confirm rules are met. */
async function completeThePeople(page: Page): Promise<void> {
  const form = page.getByRole("region", { name: "Review record" });
  await form.getByLabel("Add someone").fill("Synth Internal");
  await form.getByRole("button", { name: "Search", exact: true }).click();
  await form.getByRole("button", { name: /^Add Synth Internal/ }).first().click();
  await form.getByLabel(/^Role for /).first().selectOption({ index: 1 });
  await form.getByLabel(/^Role for Synth Internal/).selectOption({ label: "Distributor" });
}

test("TS-20 one team is pre-selected, no sensitivity is, and edits are never saved to the item", async ({ page }) => {
  await openSaved(page);
  const form = page.getByRole("region", { name: "Review record" });
  await expect(form.getByLabel("Who can see this (Required)")).not.toHaveValue("");
  await expect(form.getByLabel("Sensitivity (Required)")).toHaveValue("");
  for (const label of ["Type (Required)", "Date and time (Required)", "Title (Required)", "Summary", "Notes", "Decisions", "Outcomes", "Stakeholder views"]) {
    await expect(form.getByLabel(label, { exact: true })).toBeEditable();
  }
  await form.getByLabel("Title (Required)").fill("A title typed but not confirmed");
  await form.getByRole("button", { name: /^Remove / }).first().click();
  await expect(form.getByLabel(/^Role for /)).toHaveCount(0);

  await page.reload();
  await expect(page.getByLabel("Title (Required)")).toHaveValue("Letter on depot connection staging");
  await expect(page.getByLabel(/^Role for /)).toHaveCount(1);
});

test("TS-20 a user with two teams chooses one", async ({ page }) => {
  await signInAsSeeded(page, userOf("CAP-C35-se-lead-inbox-at-T"));
  await moveTo(page, "/capture-inbox");
  await expect(page.getByLabel("Who can see this (Required)")).toHaveValue("");
});

test("TS-20 notes and stakeholder views are hidden from a user without the profile", async ({ page }) => {
  await page.route("**/api/v1/interactions/types", async (route) => {
    const reply = await route.fetch();
    await route.fulfill({ response: reply, json: { ...(await reply.json()), hiddenFields: ["notes", "stakeholderViews"] } });
  });
  await openSaved(page);
  const form = page.getByRole("region", { name: "Review record" });
  await expect(form.getByTestId("masked-value")).toHaveCount(2);
  await expect(form.getByLabel("Notes", { exact: true })).toHaveCount(0);
});

test("CAP-07 a person with no role is named and nothing is sent", async ({ page }) => {
  await openSaved(page);
  let confirms = 0;
  page.on("request", (request) => { if (request.url().endsWith("/confirm")) confirms += 1; });
  await page.getByLabel("Sensitivity (Required)").selectOption("general");
  await page.getByRole("button", { name: "Confirm and save" }).click();

  await expect(page.getByRole("alert").filter({ hasText: "Each person needs a role before you can confirm. Add the missing roles." })).toBeVisible();
  expect(confirms).toBe(0);
});

test("FR-030 a failed confirm keeps what was entered, and so does a changed item", async ({ page }) => {
  let status = 503;
  // Set when the email itself could not be checked; otherwise the record store is what failed.
  let field: string | undefined;
  await page.route("**/api/v1/capture/items/*/confirm", (route) => route.fulfill({
    status, contentType: "application/problem+json",
    json: { type: status === 503 ? "urn:srih:problem:unavailable" : "urn:srih:problem:conflict", field },
  }));
  await openSaved(page);
  await completeThePeople(page);
  await page.getByLabel("Sensitivity (Required)").selectOption("general");
  await page.getByLabel("Title (Required)").fill("Kept title");

  await page.getByRole("button", { name: "Confirm and save" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "The hub could not save this. Nothing was saved. Try again." })).toBeVisible();
  await expect(page.getByLabel("Title (Required)")).toHaveValue("Kept title");

  field = "source_unavailable";
  await page.getByRole("button", { name: "Confirm and save" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "The hub could not check the email. Nothing was saved. Try again." })).toBeVisible();
  await expect(page.getByLabel("Title (Required)")).toHaveValue("Kept title");

  status = 412;
  field = undefined;
  await page.getByRole("button", { name: "Confirm and save" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "This item changed." })).toBeVisible();
  await expect(page.getByLabel("Title (Required)")).toHaveValue("Kept title");
});

test("CAP-10 a confirm saves one interaction and takes the item out of the inbox", async ({ page }) => {
  await offerNoMeetings(page);
  await openSaved(page);
  // Pack 2.17.0 (F-020) seeds more items into this user's inbox, so the test counts what is left instead of expecting none.
  const inbox = page.getByRole("listbox", { name: "Items to confirm" }).getByRole("option");
  const before = await inbox.count();
  await completeThePeople(page);
  await page.getByLabel("Sensitivity (Required)").selectOption("general");
  await page.getByRole("button", { name: "Confirm and save" }).click();

  await expect(page.getByText("Saved as an interaction.")).toBeVisible();
  await expect(inbox).toHaveCount(before - 1);
  await expect(page.getByTestId("header-place-capture-inbox")).toContainText(String(before - 1));
  await page.getByRole("link", { name: "Open the interaction" }).click();
  await expect(page.getByTestId("page-title")).toHaveText("Interaction");
});

test("FR-017 Discard asks first, then removes the item", async ({ page }) => {
  await offerNoMeetings(page);
  await openSaved(page);
  // Pack 2.17.0 (F-020) seeds more items into this user's inbox, so the test counts what is left instead of expecting an empty inbox.
  const inbox = page.getByRole("listbox", { name: "Items to confirm" }).getByRole("option");
  const before = await inbox.count();
  await page.getByRole("button", { name: "Discard" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Discard this item? Nothing from it will be kept.");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByTestId("capture-review")).toBeVisible();

  await page.getByRole("button", { name: "Discard" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Discard" }).click();
  await expect(inbox).toHaveCount(before - 1);
});

test("TS-07 Add person opens the register's form, and the new person joins the review with what was typed kept", async ({ page }) => {
  await openSaved(page, "CAP-C02-unknown-sender");
  await page.getByLabel("Title (Required)").fill("Kept while adding a person");
  await page.getByRole("listitem").filter({ hasText: "gov-006@gov-sim.example" }).getByRole("button", { name: "Add person" }).click();

  const dialog = page.getByRole("dialog", { name: "Add person" });
  await expect(dialog.getByLabel("Work email")).toHaveValue("gov-006@gov-sim.example");
  await dialog.getByLabel("Family name (Required)").fill("Synthetic Newcomer");
  await dialog.getByLabel("Organisation (Required)").selectOption({ index: 1 });
  await dialog.getByLabel("Team (Required)").selectOption("network");
  await dialog.getByRole("button", { name: "Save", exact: true }).click();

  await expect(dialog).toHaveCount(0);
  await expect(page.getByLabel(/^Role for .*Synthetic Newcomer/)).toBeVisible();
  await expect(page.getByLabel("Title (Required)")).toHaveValue("Kept while adding a person");
});
