// F-034 T023 (T-AREF-07, T-AREF-14, T-AACC-06, T-ALOG-02, browser parts; FR-002, FR-003, FR-004, FR-018, US4-s6, US4-s7): the hub
// administrator works the Reference lists section in the started system. Users are the seeded hub administrator; names added here
// are invented words, and every run adds its own so a repeated run meets no duplicate.
import { expect, test, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { openSignedIn, signInToShell } from "./support";

test.use({ viewport: { width: 1280, height: 900 } });

const PROBLEM_TYPE = "urn:srih:problem:";

async function openReferenceLists(page: Page): Promise<void> {
  await signInToShell(page, singleRoleUser("hub_administrator"));
  await openSignedIn(page, "/admin/reference-lists");
  await expect(page.getByTestId("reference-value-row").first()).toBeVisible();
}

const uniqueName = (stem: string) => `${stem} ${Date.now().toString(36)}`;

async function choose(page: Page, list: string): Promise<void> {
  await page.getByRole("group", { name: "Reference list" }).getByRole("button", { name: list, exact: true }).click();
  await expect(page.getByRole("group", { name: "Reference list" }).getByRole("button", { name: list, exact: true })).toHaveAttribute("aria-pressed", "true");
}

test("us1 the list picker offers the status rating as Status scale and it has no Add value", async ({ page }) => {
  await openReferenceLists(page);
  await choose(page, "Status scale");
  await expect(page.getByTestId("reference-value-row").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Add value" })).toHaveCount(0);
  await expect(page.getByText("This scale has exactly four values.")).toBeVisible();
});

test("us1 a retired value is shown in words and can be reinstated; an added topic can be renamed and retired", async ({ page }) => {
  await openReferenceLists(page);
  await choose(page, "Role");
  const retiredRow = page.getByTestId("reference-value-row").filter({ hasText: "Former Liaison" });
  await expect(retiredRow.getByText("Retired", { exact: true })).toBeVisible();

  await choose(page, "Topic");
  const name = uniqueName("Harbour works");
  await page.getByRole("button", { name: "Add value" }).click();
  await page.getByTestId("reference-value-form").getByLabel(/^Name/).fill(name);
  await page.getByTestId("reference-value-form").getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("reference-status")).toHaveText("Saved. Users see the change on their next pick list.");
  const row = page.getByTestId("reference-value-row").filter({ hasText: name });
  await expect(row.getByText("Active", { exact: true })).toBeVisible();

  const renamed = `${name} two`;
  await row.getByRole("button", { name: `Rename ${name}` }).click();
  await page.getByTestId("reference-value-form").getByLabel(/^Name/).fill(renamed);
  await page.getByTestId("reference-value-form").getByRole("button", { name: "Save" }).click();
  const renamedRow = page.getByTestId("reference-value-row").filter({ hasText: renamed });
  await expect(renamedRow).toBeVisible();

  await renamedRow.getByRole("button", { name: `Retire ${renamed}` }).click();
  await expect(renamedRow.getByText("Retired", { exact: true })).toBeVisible();
  await renamedRow.getByRole("button", { name: `Reinstate ${renamed}` }).click();
  await expect(renamedRow.getByText("Active", { exact: true })).toBeVisible();
});

test("t_aref_07 a name another value has is refused with its words, and a retired match says to reinstate", async ({ page }) => {
  await openReferenceLists(page);
  await choose(page, "Role");
  await page.getByRole("button", { name: "Add value" }).click();
  const form = page.getByTestId("reference-value-form");
  await form.getByLabel(/^Name/).fill("former liaison");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form.getByTestId("field-error")).toHaveText(/A retired value has this name\. Reinstate it instead\./);
});

test("t_aacc_06 a stale version says someone changed it first and Reload reads the list again", async ({ page }) => {
  await openReferenceLists(page);
  await choose(page, "Topic");
  await page.route("**/api/v1/register/reference-values/topic/*", (route) => (route.request().method() === "PATCH"
    ? route.fulfill({ status: 412, contentType: "application/problem+json", json: { type: `${PROBLEM_TYPE}conflict`, title: "Conflict", status: 412 } })
    : route.continue()));
  await page.getByTestId("reference-value-row").first().getByRole("button", { name: /^Retire / }).click();
  await expect(page.getByTestId("reference-problem")).toContainText("Someone changed this first. Nothing was changed.");
  await page.unroute("**/api/v1/register/reference-values/topic/*");
  await page.getByRole("button", { name: "Reload" }).click();
  await expect(page.getByTestId("reference-problem")).toHaveCount(0);
});

test("t_alog_02 when the log cannot be written the page says the change was not saved", async ({ page }) => {
  await openReferenceLists(page);
  await choose(page, "Topic");
  await page.route("**/api/v1/register/reference-values/topic", (route) => (route.request().method() === "POST"
    ? route.fulfill({ status: 503, contentType: "application/problem+json", json: { type: `${PROBLEM_TYPE}log_unavailable`, title: "Unavailable", status: 503 } })
    : route.continue()));
  await page.getByRole("button", { name: "Add value" }).click();
  await page.getByTestId("reference-value-form").getByLabel(/^Name/).fill(uniqueName("Not logged"));
  await page.getByTestId("reference-value-form").getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("reference-problem")).toContainText("Your change was not saved.");
  await expect(page.getByTestId("reference-status")).toHaveCount(0);
});
