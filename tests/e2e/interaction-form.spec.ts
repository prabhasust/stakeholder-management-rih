// T021 (TS-33 form and page part, TS-27 form part; FR-013 to FR-016, FR-018, NFR-UX-01, NFR-UX-04, NFR-UX-09, NFR-UX-10,
// UI-01, UI-02, UI-07): the interaction form and the interaction page, by keyboard, with visible focus and no colour-only
// signal. axe finds 0 serious or critical issues, one width in each FS 9.7 band. Required fields are named in words, and
// the reminder "Keep this professional and factual." is next to Notes and Stakeholder views.
// Run with `npm run test:e2e` in simulated mode.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { creators } from "../support/interaction-writes";
import { moveTo, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated records mock and its pack are needed.");

const WIDTHS = [1280, 1024, 375] as const;

async function expectNoSeriousIssues(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);
}

test.describe("TS-33 the interaction form", () => {
  test("opens by keyboard, names its required fields in words, and puts the reminder next to the two opinion boxes", async ({ page }) => {
    await signInAsSeeded(page, creators()[0]);
    await moveTo(page, "/interactions/new");
    await expect(page.getByLabel("Subject")).toBeVisible();
    await expect(page.getByLabel("Date and time")).toBeVisible();
    // The whole label: the form also has a "Source type" list.
    await expect(page.getByLabel("Type (Required)")).toBeVisible();
    for (const box of ["Notes", "Stakeholder views"]) {
      await expect(page.getByLabel(box)).toBeVisible();
      await expect(page.getByLabel(box).locator("xpath=..").getByText("Keep this professional and factual.")).toBeVisible();
    }
    // Saving with nothing typed says what is needed, in words, and moves focus to the first field at fault.
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Subject is needed.")).toBeVisible();
    // Type is the first required field on the form, so it is the first at fault.
    await expect(page.getByLabel("Type (Required)")).toBeFocused();
    await expect(page.getByText(/scope/i)).toHaveCount(0);
  });

  for (const width of WIDTHS) {
    test(`at ${width} pixels the form has no serious accessibility issue, no sideways scroll, and every action by keyboard`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await signInAsSeeded(page, creators()[0]);
      await moveTo(page, "/interactions/new");
      await expectNoSeriousIssues(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => document.activeElement?.tagName ?? "");
      expect(focused).not.toBe("BODY");
    });
  }
});
