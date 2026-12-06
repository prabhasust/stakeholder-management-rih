// T015 (F-028 US1; FR-008, US1-s5; T-MEM-01, T-MEM-02): the pane keeps nothing. Closing it, reloading and signing out
// each leave no question or answer anywhere in the browser. Runs against the started system. Synthetic data only.
import { expect, test } from "@playwright/test";
import { ask, openAskPane, signInAsAsker } from "./ask-pane-support";

test.use({ viewport: { width: 1280, height: 900 } });

const QUESTION = "What is a good recipe for pumpkin soup?";

test("nothing is written to browser storage or the address, and a new open shows the pane empty", async ({ page }) => {
  await signInAsAsker(page);
  const addressBefore = page.url();
  await openAskPane(page);
  await ask(page, QUESTION);
  await expect(page.getByTestId("ask-exchange")).toHaveCount(1);

  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie);
  expect(stored).not.toContain("pumpkin");
  expect(page.url()).toBe(addressBefore);

  await page.getByTestId("ask-close").click();
  await openAskPane(page);
  await expect(page.getByTestId("ask-exchange")).toHaveCount(0);
});

test("a full reload brings the pane back closed and empty", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  await ask(page, QUESTION);
  await page.reload();
  await expect(page.getByTestId("hub-content")).toBeVisible();
  await expect(page.getByTestId("ask-pane")).toHaveCount(0);
  await openAskPane(page);
  await expect(page.getByTestId("ask-exchange")).toHaveCount(0);
});

test("signing out clears the pane, and the next person sees nothing of it", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  await ask(page, QUESTION);
  await page.getByTestId("user-menu-button").click();
  await page.getByTestId("sign-out").click();
  await expect(page.getByTestId("ask-pane")).toHaveCount(0);
  expect(await page.content()).not.toContain("pumpkin");
});
