// T010 (TS-09; FR-004, SIM-PRN-06, G3 item 8): the end-to-end run uses the system `startSystem()` starts (global setup),
// so a seeded user signs in on the started web app, sees the simulated-data marker, and every page the shell registers
// opens without the error state.
import { expect, test } from "@playwright/test";
import { NAVIGATION_CATALOGUE } from "../../packages/navigation-catalogue";
import { singleRoleUser } from "../helpers/shell-users";
import { signInToShell } from "./support";

const PAGE_FAULT = "Something went wrong on this page. Try again, or go to Home.";

test("a seeded user signs in on the started web app and the shell shows SIMULATED DATA", async ({ page }) => {
  await signInToShell(page, singleRoleUser("engager"));
  await expect(page.getByTestId("simulated-data-marker")).toContainText("SIMULATED DATA");
});

test("every page the shell registers opens without the error state", async ({ page }) => {
  await signInToShell(page, singleRoleUser("engager"));
  for (const item of NAVIGATION_CATALOGUE) {
    await page.goto(item.path);
    await expect(page.getByTestId("page-title"), item.path).toBeVisible();
    await expect(page.getByText(PAGE_FAULT), item.path).toHaveCount(0);
    await expect(page.getByTestId("hub-unavailable"), item.path).toHaveCount(0);
  }
});
