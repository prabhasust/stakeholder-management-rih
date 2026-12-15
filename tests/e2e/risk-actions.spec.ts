// F-023 T070 (FR-007, FR-009, FR-022, FR-024): changing the owner, closing and archiving a risk in the web app.
import { expect, test, type Page } from "@playwright/test";
import { resetRecords, setRecordsFault } from "./framework-support";
import { openAs, packRisk, riskPage } from "./risk-support";

test.use({ viewport: { width: 1280, height: 900 } });
test.afterEach(async ({ request }) => {
  await setRecordsFault(request, "none");
  await resetRecords(request);
});

// The pack's two internal people paired with a hub account: only the Network one may own a Network risk.
const NETWORK_PERSON = "Synth InternalNET";
const OTHER_TEAM_PERSON = "Synth InternalRET";

async function openRisk(page: Page, caseId: string, profile = "lead") {
  await openAs(page, profile, `/risks/${packRisk(caseId).id}`);
  return riskPage(page);
}

async function choose(page: Page, action: string): Promise<void> {
  await page.getByRole("button", { name: "More actions", exact: true }).click();
  await page.getByRole("menuitem", { name: action }).click();
}

async function chooseOwner(page: Page, name: string): Promise<void> {
  await choose(page, "Change owner");
  const picker = page.getByTestId("owner-picker");
  await picker.getByRole("option", { name: new RegExp(name) }).click();
  await picker.getByRole("button", { name: "Save", exact: true }).click();
}

test("fr_007 a new owner is shown on the page, and someone who can't own the risk is refused in words", async ({ page }) => {
  const view = await openRisk(page, "RSK-READY");
  await chooseOwner(page, OTHER_TEAM_PERSON);
  const picker = page.getByTestId("owner-picker");
  await expect(picker).toContainText("This person can't own this risk.");
  await picker.getByRole("button", { name: "Cancel" }).click();
  await chooseOwner(page, NETWORK_PERSON);
  await expect(picker).toHaveCount(0);
  await expect(view.getByTestId("risk-highlights")).toContainText(NETWORK_PERSON);
});

test("fr_009 a risk is closed after a confirm step", async ({ page }) => {
  const view = await openRisk(page, "RSK-OWN-ENGAGER");
  await choose(page, "Close risk");
  const dialog = page.getByTestId("risk-close-dialog");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(view.getByTestId("risk-highlights")).toContainText("Open");
  await choose(page, "Close risk");
  await dialog.getByRole("button", { name: "Close risk" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(view.getByTestId("risk-highlights")).toContainText("Closed");
});

test("fr_006 closing an escalated risk is refused in words, and archiving it is not offered", async ({ page }) => {
  await openRisk(page, "RSK-ESC-ELT");
  await choose(page, "Close risk");
  const dialog = page.getByTestId("risk-close-dialog");
  await dialog.getByRole("button", { name: "Close risk" }).click();
  await expect(dialog).toContainText("This risk is escalated. Clear the escalation with a note first.");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "More actions", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Archive" })).toHaveCount(0);
});

test("fr_024 a change to a risk archived meanwhile says it can't be changed", async ({ page }) => {
  // The page was read before the archive, so the door's refusal is answered here as an archived risk's would be.
  await page.route("**/api/v1/risks/*/close", (route) => route.fulfill({
    status: 400, contentType: "application/problem+json", json: { type: "urn:srih:problem:bad_request", title: "The request is not valid.", status: 400, field: "state" },
  }));
  await openRisk(page, "RSK-OWN-ENGAGER");
  await choose(page, "Close risk");
  const dialog = page.getByTestId("risk-close-dialog");
  await dialog.getByRole("button", { name: "Close risk" }).click();
  await expect(dialog).toContainText("This risk is archived, so it can't be changed.");
});

test("fr_009 an archived risk says so and offers no change", async ({ page }) => {
  const view = await openRisk(page, "RSK-OWN-ENGAGER");
  await choose(page, "Archive");
  await page.getByTestId("risk-archive-dialog").getByRole("button", { name: "Archive", exact: true }).click();
  await expect(view.getByTestId("risk-highlights")).toContainText("Archived");
  for (const name of ["Edit", "Escalate", "More actions"]) await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);
});

test("fr_024 a risk someone else changed first is read again from the dialog", async ({ page }) => {
  // The door's answer to a stale version, then the risk as the other change left it.
  const risk = packRisk("RSK-OWN-ENGAGER");
  let changedElsewhere = false;
  await page.route("**/api/v1/risks/*/close", async (route) => {
    changedElsewhere = true;
    await route.fulfill({
      status: 412, contentType: "application/problem+json", json: { type: "urn:srih:problem:conflict", title: "The record was changed.", status: 412 },
    });
  });
  await page.route(`**/api/v1/risks/${risk.id}`, async (route) => {
    const reply = await route.fetch();
    await route.fulfill({ response: reply, json: { ...await reply.json(), ...(changedElsewhere ? { status: "closed" } : {}) } });
  });

  await openRisk(page, "RSK-OWN-ENGAGER");
  await choose(page, "Close risk");
  const dialog = page.getByTestId("risk-close-dialog");
  await dialog.getByRole("button", { name: "Close risk" }).click();
  await expect(dialog).toContainText("Someone changed this first. Nothing was changed.");
  await dialog.getByRole("button", { name: "Reload" }).click();
  await expect(dialog).toHaveCount(0);
  await expect((await riskPage(page)).getByTestId("risk-highlights")).toContainText("Closed");
});

test("fr_022 an archived risk from the pack says it is archived", async ({ page }) => {
  const view = await openRisk(page, "RSK-ARCHIVED", "steward");
  await expect(view.getByTestId("risk-highlights")).toContainText("Archived");
});
