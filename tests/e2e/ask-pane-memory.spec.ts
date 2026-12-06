// T015 (F-028 US1; FR-008, US1-s5; T-MEM-01, T-MEM-02): the pane keeps nothing. Closing it, reloading and signing out
// each leave no question or answer anywhere in the browser. Runs against the started system. Synthetic data only.
import { expect, test, type Page } from "@playwright/test";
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

/** Holds the reply back until `release` is called, and says whether the browser gave up on the request meanwhile. */
async function holdReply(page: Page) {
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => { release = resolve; });
  const state = { sent: 0, abandoned: false };
  page.on("requestfailed", (request) => { if (request.url().endsWith("/api/v1/assistant/questions")) state.abandoned = true; });
  await page.route("**/api/v1/assistant/questions", async (route) => {
    state.sent += 1;
    await held;
    await route.continue().catch(() => undefined);
  });
  return { release, state };
}

test("T-MEM-02 with the reply held back, Close aborts the request and nothing appears later", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  const hold = await holdReply(page);
  await page.getByTestId("ask-question").fill(QUESTION);
  await page.getByTestId("ask-submit").click();
  await expect(page.getByTestId("ask-working")).toBeVisible();
  await page.getByTestId("ask-close").click();
  await expect(page.getByTestId("ask-pane")).toHaveCount(0);
  hold.release();
  await openAskPane(page);
  await expect(page.getByTestId("ask-exchange")).toHaveCount(0);
  await expect(page.getByTestId("ask-answer-text")).toHaveCount(0);
  expect(hold.state.sent).toBe(1);
});

test("T-MEM-02 with the reply held back, signing out clears the pane and nothing appears for the next person", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  const hold = await holdReply(page);
  await page.getByTestId("ask-question").fill(QUESTION);
  await page.getByTestId("ask-submit").click();
  await expect(page.getByTestId("ask-working")).toBeVisible();
  await page.getByTestId("user-menu-button").click();
  await page.getByTestId("sign-out").click();
  await expect(page.getByTestId("ask-pane")).toHaveCount(0);
  hold.release();
  expect(await page.content()).not.toContain("pumpkin");
  await expect(page.getByTestId("ask-exchange")).toHaveCount(0);
});
