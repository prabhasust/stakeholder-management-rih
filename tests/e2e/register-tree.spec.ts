// F-014 T025 (FR-018 to FR-021; UI-03): the organisation tree, the earlier name and the move dialog in the started web
// app, signed in as seeded users.
// - The tree is a nested list; each node with units has a button that expands and collapses it by keyboard; there are
//   no level numbers and no counts of hidden nodes.
// - When the tree reply says `truncated`, the page says "Not every unit is shown here. Open a unit to see the units
//   under it." (the reply is set by the test: the pack has no organisation wide enough to be cut).
// - "Previously called … until …" shows for a unit with a stored rename.
// - The move dialog lists only organisations the user may open.
import { expect, test, type Page } from "@playwright/test";
import { moveTo, readerOf, seedRows, signInAsSeeded } from "./framework-support";
import { seededUsers } from "../../data/synthetic/seeded-users";

test.use({ viewport: { width: 1280, height: 900 } });

const organisations = () => seedRows("accounts");
const nameOf = (row: Record<string, unknown>) => String(row.name);
/** Whether a seeded user may open an organisation row, from F-006's access answer key. */
const mayOpen = (hubUserId: string, row: Record<string, unknown>) => readerOf(String(row.accountid), (candidate) => candidate.hubUserId === hubUserId) === hubUserId;

async function openOrganisation(page: Page, id: string): Promise<void> {
  await moveTo(page, `/stakeholders/organisations/${id}`);
  await expect(page.getByTestId("organisation-page")).toBeVisible();
}

const energyPolicyBranch = () => organisations().find((row) => nameOf(row) === "Energy Policy Branch")!;
const idOf = (row: Record<string, unknown>) => String(row.accountid);
/** A data steward or S&E lead (who may edit any record they may open) who may open the three organisations these tests use. */
const networkUser = () => {
  const needed = ["City and Environment Directorate", "Energy Policy Branch", "Net Zero Precincts Section"].map((name) => organisations().find((row) => nameOf(row) === name)!);
  const user = seededUsers().find((candidate) => (candidate.roles.includes("data_steward") || candidate.roles.includes("se_lead")) && needed.every((row) => mayOpen(candidate.hubUserId, row)));
  if (!user) throw new Error("No seeded data steward or S&E lead may open the three organisations the tree tests use.");
  return user.hubUserId;
};

test("UI-03 the tree is a nested list that expands and collapses by keyboard, with no level numbers or hidden counts", async ({ page }) => {
  await signInAsSeeded(page, networkUser());
  await openOrganisation(page, idOf(organisations().find((row) => nameOf(row) === "City and Environment Directorate")!));
  const tree = page.getByTestId("organisation-tree");
  await expect(tree).toBeVisible();
  await expect(tree.getByRole("list").first()).toBeVisible();
  const toggle = tree.locator("button[aria-expanded]").first();
  await toggle.focus();
  const before = await toggle.getAttribute("aria-expanded");
  await page.keyboard.press("Enter");
  await expect(toggle).not.toHaveAttribute("aria-expanded", String(before));
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", String(before));

  // Expanded, every node shows its name only: no level number, no "hidden" word, no number in brackets.
  for (const button of await tree.locator("button[aria-expanded='false']").all()) await button.click();
  const text = await tree.innerText();
  expect(text).not.toMatch(/level\s*\d|\bhidden\b|\(\d+\)/i);
});

test("UI-03 a truncated tree says so in words", async ({ page }) => {
  await signInAsSeeded(page, networkUser());
  const unit = energyPolicyBranch();
  await page.route(`**/api/v1/register/organisations/${idOf(unit)}/tree`, async (route) => {
    const reply = await route.fetch();
    const body = await reply.json();
    await route.fulfill({ response: reply, json: { ...body, truncated: true } });
  });
  await openOrganisation(page, idOf(unit));
  await expect(page.getByTestId("tree-truncated")).toHaveText("Not every unit is shown here. Open a unit to see the units under it.");
});

test("UI-03 a renamed unit shows 'Previously called … until …'", async ({ page }) => {
  await signInAsSeeded(page, networkUser());
  const renamed = organisations().find((row) => nameOf(row) === "Net Zero Precincts Section")!;
  await openOrganisation(page, idOf(renamed));
  await expect(page.getByTestId("organisation-earlier-name")).toHaveText(/^Previously called Sustainability Section until \d{1,2} \w{3,9} \d{4}$/);
});

test("UI-04 the move dialog lists only organisations the user may open", async ({ page }) => {
  const user = networkUser();
  await signInAsSeeded(page, user);
  const hidden = organisations().filter((row) => !mayOpen(user, row) && row.statecode !== 1);
  await openOrganisation(page, idOf(energyPolicyBranch()));
  await page.getByRole("button", { name: "Move", exact: true }).click();
  const dialog = page.getByTestId("move-dialog");
  await expect(dialog).toBeVisible();
  const options = dialog.getByRole("option");
  await expect(options.first()).toBeVisible();
  const names = await options.allInnerTexts();
  const allowed = organisations().filter((row) => mayOpen(user, row) && row.statecode !== 1).map(nameOf);
  expect(names.length).toBeGreaterThan(0);
  for (const name of names) expect(allowed, `"${name}" is one the user may open`).toContain(name.trim());
  for (const row of hidden) expect(names.map((name) => name.trim()), `hidden "${nameOf(row)}" is not listed`).not.toContain(nameOf(row));
});
