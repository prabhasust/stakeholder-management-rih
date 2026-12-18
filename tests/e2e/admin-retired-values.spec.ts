// F-034 T025 (T-AREF-03 and T-ARET-08, browser parts; FR-003, FR-005, FR-008, US1-s3, US2-s1, D-15): a record page shows the current
// name of a code or lookup and marks a retired one "(Retired)"; and a value retired by the administrator while an engager has a
// form open is refused on that engager's save with the form's own "no longer in use" words. Users, records and names come from
// the administration answer key. Written before the screens and doors change (T026), so it fails first.
import { expect, test } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { adminKey } from "../support/admin-doors";
import { seedTable, userMayOpen } from "../support/register-doors";
import { moveTo, signInAsSeeded } from "./framework-support";
import { openSignedIn, signInToShell, webOrigin } from "./support";

test.use({ viewport: { width: 1280, height: 900 } });

interface KeyCarrier { list: string; valueId: string; carriedBy: string[] }
const carrier = (list: string) => (adminKey().retiredCarriers as KeyCarrier[]).find((entry) => entry.list === list)!;
const keyName = (list: string, id: string) =>
  ((adminKey().referenceLists as Array<{ list: string; values: Array<{ id: string; name: string }> }>).find((entry) => entry.list === list)!).values.find((value) => value.id === id)!.name;

test("t_aref_03 an issue page shows the retired category's name with (Retired)", async ({ page }) => {
  const issue = seedTable("srih_issues").find((row) => row.record.itemId === carrier("category").carriedBy[0])!;
  const viewer = seededUsers().find((user) => user.roles.includes("engager") && userMayOpen(user.hubUserId, issue))!;
  await signInAsSeeded(page, viewer.hubUserId);
  await moveTo(page, `/framework/records/issue/${issue.id}`);
  const name = keyName("category", carrier("category").valueId);
  await expect(page.getByText(`${name} (Retired)`)).toBeVisible();
});

test("t_aret_08 a value retired while a form is open is refused on save, in the form's words", async ({ page, browser }) => {
  const engager = (adminKey().pickLists as Array<{ asUser: string }>)[0].asUser;
  await signInAsSeeded(page, engager);
  await moveTo(page, "/stakeholders");
  await page.getByTestId("quick-create").getByRole("button", { name: /Create/ }).click();
  await page.getByTestId("quick-create").getByRole("menuitem", { name: "Organisation", exact: true }).click();
  const form = page.getByTestId("organisation-form");
  await expect(form).toBeVisible();
  const typeSelect = form.getByLabel(/^Organisation type/);
  // The pick list loads after the form opens; wait for a real value before reading one.
  await expect(typeSelect.locator("option")).not.toHaveCount(1);
  await expect(typeSelect.locator("option", { hasText: /^(?!Choose|Loading)/ }).first()).toBeAttached();
  const chosen = (await typeSelect.locator("option").allTextContents()).find((text) => text !== "" && !/^(Choose|Loading)/.test(text))!;

  // The administrator retires that type in their own browser while the engager's form stays open.
  const adminContext = await browser.newContext({ ignoreHTTPSErrors: true, baseURL: webOrigin });
  const adminPage = await adminContext.newPage();
  try {
    await signInToShell(adminPage, singleRoleUser("hub_administrator"));
    await openSignedIn(adminPage, "/admin/reference-lists");
    await expect(adminPage.getByTestId("reference-value-row").first()).toBeVisible();
    await adminPage.getByRole("group", { name: "Reference list" }).getByRole("button", { name: "Organisation type", exact: true }).click();
    const row = adminPage.getByTestId("reference-value-row").filter({ hasText: chosen });
    await row.getByRole("button", { name: `Retire ${chosen}` }).click();
    await expect(row.getByText("Retired", { exact: true })).toBeVisible();

    await form.getByLabel(/^Name/).fill("Retired type check");
    await typeSelect.selectOption({ label: chosen });
    await form.getByLabel(/^Stakeholder group/).selectOption({ index: 1 });
    await form.getByLabel(/^Organisation status/).selectOption({ index: 1 });
    await form.getByLabel(/^Team/).selectOption({ index: 1 });
    await form.getByRole("button", { name: "Save", exact: true }).click();
    await expect(form.getByText("Organisation type is no longer in use. Choose another.")).toBeVisible();
    await row.getByRole("button", { name: `Reinstate ${chosen}` }).click();
    await expect(row.getByText("Active", { exact: true })).toBeVisible();
  } finally {
    await adminContext.close().catch(() => undefined);
  }
});
