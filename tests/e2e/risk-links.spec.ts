// F-023 T077 (TS-24; FR-015, FR-016, FR-022): adding and ending a person, an issue and an interaction on a risk's page,
// with the words for each refusal. The refusals themselves are tested at the doors (tests/system/risk-links).
import { expect, test, type Page } from "@playwright/test";
import { resetRecords } from "./framework-support";
import { openAs, packRisk, riskPage } from "./risk-support";

test.use({ viewport: { width: 1280, height: 900 } });
test.afterEach(async ({ request }) => {
  await resetRecords(request);
});

async function openRisk(page: Page, caseId: string) {
  await openAs(page, "lead", `/risks/${packRisk(caseId).id}`);
  return riskPage(page);
}

/** Searches in an open dialog and returns the choices offered. */
async function search(page: Page, testId: string, field: string, keyword: string) {
  const dialog = page.getByTestId(testId);
  await dialog.getByRole("searchbox", { name: field }).fill(keyword);
  await dialog.getByRole("button", { name: "Search", exact: true }).click();
  const options = dialog.getByRole("listbox", { name: "Matches" }).getByRole("option");
  await expect(options.first()).toBeVisible();
  return options;
}

/** Answers a door with a refusal that names a field, as the backend words it. */
async function refuse(page: Page, address: string, field: string): Promise<void> {
  await page.route(address, (route) => route.fulfill({
    status: 400, contentType: "application/problem+json", json: { type: "urn:srih:problem:bad_request", title: "The request is not valid.", status: 400, field },
  }));
}

async function chooseInternalPersonAndRole(page: Page) {
  await page.getByRole("button", { name: "Add person", exact: true }).click();
  await (await search(page, "risk-add-person-dialog", "Search people", "Synth Internal")).filter({ hasText: "Synth InternalNET" }).click();
  const dialog = page.getByTestId("risk-add-person-dialog");
  await dialog.getByRole("combobox", { name: "Role on this risk" }).selectOption({ index: 1 });
  return dialog;
}

test("fr_015 a person is added with a role of their side, and removed again", async ({ page }) => {
  const view = await openRisk(page, "RSK-OWN-ENGAGER");
  const card = view.getByTestId("risk-people-card");
  await expect(card.getByRole("heading", { name: "People (0)" })).toBeVisible();
  const dialog = await chooseInternalPersonAndRole(page);
  await dialog.getByRole("button", { name: "Add person", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(card.getByRole("heading", { name: "People (1)" })).toBeVisible();
  await expect(card.getByRole("listitem")).toContainText("Synth InternalNET");

  await card.getByRole("button", { name: "Remove Synth InternalNET" }).click();
  await page.getByTestId("risk-remove-person-dialog").getByRole("button", { name: "Remove", exact: true }).click();
  await expect(card.getByRole("heading", { name: "People (0)" })).toBeVisible();
});

test("fr_015 the role picker offers only roles of the person's side that are in use", async ({ page }) => {
  // One client role is marked retired in the reply, to see it left out.
  let retiredName = "";
  let offered: string[] = [];
  await page.route("**/api/v1/risks/settings", async (route) => {
    const reply = await route.fetch();
    const body = await reply.json();
    const client = body.roles.filter((role: { side: string; retired: boolean }) => role.side === "client" && !role.retired);
    retiredName = client[0].name;
    offered = client.slice(1).map((role: { name: string }) => role.name);
    const spare = { ...client[0], id: "00000000-0000-4000-8000-0000000000aa", name: "Synthetic adviser" };
    offered.push(spare.name);
    await route.fulfill({ response: reply, json: { ...body, roles: [...body.roles.map((role: object) => (role === client[0] ? { ...role, retired: true } : role)), spare] } });
  });
  await openRisk(page, "RSK-OWN-ENGAGER");
  const dialog = await chooseInternalPersonAndRole(page);
  const options = dialog.getByRole("combobox", { name: "Role on this risk" }).getByRole("option");
  await expect(options).toHaveText(["Choose a role", ...offered]);
  expect(offered).not.toContain(retiredName);
});

test("fr_015 each refusal of a new person link is said in words", async ({ page }) => {
  await openRisk(page, "RSK-OWN-ENGAGER");
  for (const [field, words] of [
    ["person", "We can't find that record. Choose another."],
    // The dialog offers only roles of the person's side, so the refusal a user can meet is a role retired since it opened.
    ["role", "That role is no longer in use. Choose another."],
    ["link", "That is already linked to this risk. Choose another."],
  ]) {
    await refuse(page, "**/api/v1/risks/*/people", field);
    const dialog = await chooseInternalPersonAndRole(page);
    await dialog.getByRole("button", { name: "Add person", exact: true }).click();
    await expect(dialog.getByRole("alert")).toHaveText(words);
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await page.unroute("**/api/v1/risks/*/people");
  }
});

for (const [table, field, card] of [["issue", "Search issues", "Issues"], ["interaction", "Search interactions", "Interactions"]]) {
  test(`fr_016 an ${table} is linked, refused a second time in words, and unlinked`, async ({ page }) => {
    const view = await openRisk(page, "RSK-OWN-ENGAGER");
    const list = view.getByTestId(`risk-${table}s-card`);
    const link = async () => {
      await page.getByRole("button", { name: `Link ${table}`, exact: true }).click();
      await (await search(page, `risk-link-${table}-dialog`, field, "Synth")).first().click();
      await page.getByTestId(`risk-link-${table}-dialog`).getByRole("button", { name: `Link ${table}`, exact: true }).click();
    };
    await link();
    await expect(list.getByRole("heading", { name: `${card} (1)` })).toBeVisible();
    await link();
    const dialog = page.getByTestId(`risk-link-${table}-dialog`);
    await expect(dialog.getByRole("alert")).toHaveText("That is already linked to this risk. Choose another.");
    await dialog.getByRole("button", { name: "Cancel" }).click();

    await list.getByRole("button", { name: /^Unlink / }).click();
    await page.getByTestId("risk-unlink-dialog").getByRole("button", { name: "Unlink", exact: true }).click();
    await expect(list.getByRole("heading", { name: `${card} (0)` })).toBeVisible();
  });
}

test("fr_024 a link ended by someone else first offers a reload", async ({ page }) => {
  await page.route("**/api/v1/risks/*/people/*/end", (route) => route.fulfill({
    status: 404, contentType: "application/problem+json", json: { type: "urn:srih:problem:not_found", title: "Not found.", status: 404 },
  }));
  const view = await openRisk(page, "RSK-READY");
  await view.getByTestId("risk-people-card").getByRole("button", { name: /^Remove / }).first().click();
  const dialog = page.getByTestId("risk-remove-person-dialog");
  await dialog.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(dialog.getByRole("alert")).toBeVisible();
  await dialog.getByRole("button", { name: "Reload" }).click();
  await expect(dialog).toHaveCount(0);
});
