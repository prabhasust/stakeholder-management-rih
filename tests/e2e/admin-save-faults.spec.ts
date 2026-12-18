// F-034 T023 (T-AUX-03; FR-018, FR-030, US7-s5): the hub made busy (429), slow (a timeout) and down (no answer) on a save. The page
// shows F-013's words, keeps what was typed and never says Saved. The reference-list save stands for every admin save: all of
// them go through `useSave` (the Settings, measure and Usage sections repeat the check in their own specs).
import { expect, test, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { openSignedIn, signInToShell } from "./support";

test.use({ viewport: { width: 1280, height: 900 } });

const ADD_ADDRESS = "**/api/v1/register/reference-values/topic";

async function startAdd(page: Page, name: string): Promise<void> {
  await signInToShell(page, singleRoleUser("hub_administrator"));
  await openSignedIn(page, "/admin/reference-lists");
  await page.getByRole("group", { name: "Reference list" }).getByRole("button", { name: "Topic", exact: true }).click();
  await page.getByRole("button", { name: "Add value" }).click();
  await page.getByTestId("reference-value-form").getByLabel(/^Name/).fill(name);
}

async function expectNotSaved(page: Page, words: string, name: string): Promise<void> {
  await page.getByTestId("reference-value-form").getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("reference-problem")).toContainText(words);
  await expect(page.getByTestId("reference-value-form").getByLabel(/^Name/)).toHaveValue(name);
  await expect(page.getByText(/^Saved/)).toHaveCount(0);
}

test("t_aux_03 busy: 429 gives the busy words, keeps the input and never says Saved", async ({ page }) => {
  const name = "Busy test topic";
  await startAdd(page, name);
  await page.route(ADD_ADDRESS, (route) => (route.request().method() === "POST"
    ? route.fulfill({ status: 429, headers: { "Retry-After": "30" }, contentType: "application/problem+json", json: { type: "urn:srih:problem:throttled", title: "Busy", status: 429 } })
    : route.continue()));
  await expectNotSaved(page, "The hub is busy right now. Your change was not saved. Try again in a minute.", name);
});

test("t_aux_03 slow: a timeout gives the could-not-save words, keeps the input and never says Saved", async ({ page }) => {
  const name = "Slow test topic";
  await startAdd(page, name);
  await page.route(ADD_ADDRESS, (route) => (route.request().method() === "POST"
    ? route.fulfill({ status: 504, contentType: "application/problem+json", json: { type: "urn:srih:problem:unavailable", title: "Timed out", status: 504 } })
    : route.continue()));
  await expectNotSaved(page, "The hub could not save this change. Nothing was changed. Try again.", name);
});

test("t_aux_03 down: no answer gives the not-available words, keeps the input and never says Saved", async ({ page }) => {
  const name = "Down test topic";
  await startAdd(page, name);
  await page.route(ADD_ADDRESS, (route) => (route.request().method() === "POST" ? route.abort("connectionrefused") : route.continue()));
  await expectNotSaved(page, "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes.", name);
});
