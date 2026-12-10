// F-018 T063 (TS-35; FR-026, NFR-UX-06; Story 7 scenarios 3 and 5): the hub on a phone. The bottom bar holds "Capture",
// "Log an interaction" is the first action on Home and in the More panel, and the log form saves a draft.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { creators } from "../support/interaction-writes";
import { signInAsSeeded, webMode } from "./framework-support";
import { signInToShell } from "./support";

test.skip(webMode() !== "simulated", "The simulated records mock and its pack are needed.");
test.use({ viewport: { width: 390, height: 844 } });

const sidewaysScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test("the bottom bar holds Capture, which opens the capture inbox", async ({ page }) => {
  await signInAsSeeded(page, creators()[0]);
  await page.getByTestId("bottom-bar").getByRole("link", { name: "Capture" }).click();
  await expect(page.getByTestId("page-title")).toHaveText("Capture inbox");
  await expect(page).toHaveURL(/\/capture-inbox$/);
});

test("a user who does not use capture has no Capture in the bottom bar", async ({ page }) => {
  await signInToShell(page, singleRoleUser("executive"));
  await expect(page.getByTestId("bottom-bar-home")).toBeVisible();
  await expect(page.getByTestId("bottom-bar").getByRole("link", { name: "Capture" })).toHaveCount(0);
});

test("Log an interaction is the first action on Home", async ({ page }) => {
  await signInAsSeeded(page, creators()[0]);
  await expect(page.getByRole("main").getByRole("button").first()).toHaveText("Log an interaction");
  expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
});

test("Log an interaction is first in the More panel, and the log form saves a draft", async ({ page }) => {
  await signInAsSeeded(page, creators()[0]);
  await page.getByTestId("bottom-bar-more").click();
  const panel = page.getByTestId("more-panel");
  const log = panel.getByRole("button", { name: "Log an interaction" });
  await expect(log).toBeVisible();
  await expect(panel.locator("button, a[href]").first()).toHaveText("Log an interaction");
  const results = await new AxeBuilder({ page }).include("[data-testid='more-panel']").analyze();
  expect(results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);
  await log.click();
  await expect(panel).toBeHidden();

  await page.getByLabel("Type (Required)").selectOption({ label: "Call" });
  await page.getByLabel("Date and time").fill("2026-11-30T10:00");
  await page.getByLabel("Subject").fill("Synthetic call logged from a phone");
  // A user with more than one team is asked which.
  const team = page.getByLabel("Team (Required)");
  if (await team.isVisible()) await team.selectOption({ index: 1 });
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Draft", { exact: true })).toBeVisible();
  expect(await sidewaysScroll(page)).toBeLessThanOrEqual(0);
});
