// F-025 T085 (TS-25; NFR-002, NFR-UX-01, NFR-UX-06, SC-010): every F-025 screen and the assessment form meet WCAG 2.1 AA.
// axe (wcag2a, wcag2aa, wcag21a, wcag21aa) finds no violation on each screen at 1280, 1024 and 375 px, in the light theme, signed in
// as a holder of the column profile. Under 768 px the map and the heat map show their tables first.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { moveTo } from "./framework-support";
import { openAs, pageOfCase, recorderOf } from "./relationship-support";

async function expectNoViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const findings = results.violations.flatMap((violation) =>
    violation.nodes.map((node) => `${label}: ${violation.id} at ${node.target.join(" ")}: ${node.failureSummary ?? violation.help}`));
  expect(findings).toEqual([]);
}

/** A screen: where it is, and what shows when it has finished loading. */
interface Screen { name: string; path: string; ready: (page: Page) => ReturnType<Page["getByTestId"]>; before?: (page: Page) => Promise<void> }
const SCREENS: Screen[] = [
  { name: "priority list", path: "/priority-map", ready: (page) => page.getByTestId("priority-list") },
  { name: "priority map", path: "/priority-map?view=map", ready: (page) => page.getByTestId("priority-map-view") },
  { name: "heat map", path: "/priority-map/heat-map", ready: (page) => page.getByTestId("heat-map") },
  { name: "needs attention", path: "/priority-map/needs-attention", ready: (page) => page.getByTestId("needs-attention") },
  { name: "person page", path: pageOfCase("ASM-OWN-PRIMARY"), ready: (page) => page.getByTestId("latest-assessment") },
  { name: "organisation page", path: pageOfCase("ASM-HEAT-ALL"), ready: (page) => page.getByTestId("organisation-relationship-status") },
];

for (const width of [1280, 1024, 375]) {
  test.describe(`at ${width} pixels`, () => {
    test.use({ viewport: { width, height: 900 } });

    test(`nfr_ux_01 every F-025 screen has no axe violation at ${width}`, async ({ page }) => {
      test.setTimeout(240_000);
      await openAs(page, recorderOf("ASM-OWN-PRIMARY"), "/priority-map");
      for (const screen of SCREENS) {
        await moveTo(page, screen.path);
        await expect(screen.ready(page), screen.name).toBeVisible({ timeout: 30_000 });
        await expectNoViolations(page, `${screen.name} at ${width}`);
      }
      // The two table twins, which the map and the heat map offer.
      await moveTo(page, "/priority-map?view=map");
      await expect(page.getByTestId("priority-map-view")).toBeVisible({ timeout: 30_000 });
      const toTable = page.getByRole("button", { name: "Show as a table" });
      if (await toTable.count() > 0) await toTable.click();
      await expect(page.getByTestId("priority-map-table")).toBeVisible();
      await expectNoViolations(page, `map table at ${width}`);
      await moveTo(page, "/priority-map/heat-map");
      await expect(page.getByTestId("heat-map")).toBeVisible({ timeout: 30_000 });
      const heatToTable = page.getByRole("button", { name: "Show as a table" });
      if (await heatToTable.count() > 0) await heatToTable.click();
      await expect(page.getByTestId("heat-table")).toBeVisible();
      await expectNoViolations(page, `heat table at ${width}`);
    });

    test(`nfr_ux_06 the assessment form has no axe violation at ${width}`, async ({ page }) => {
      await openAs(page, recorderOf("ASM-OWN-PRIMARY"), pageOfCase("ASM-OWN-PRIMARY"));
      await page.getByRole("button", { name: "Record an assessment" }).click();
      await expect(page.getByTestId("assessment-form")).toBeVisible();
      await expectNoViolations(page, `form at ${width}`);
    });
  });
}

test.describe("under 768 px", () => {
  test.use({ viewport: { width: 375, height: 800 } });
  test("nfr_ux_05 the map and the heat map show their tables first", async ({ page }) => {
    await openAs(page, recorderOf("ASM-OWN-PRIMARY"), "/priority-map?view=map");
    await expect(page.getByTestId("priority-map-table")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("priority-map")).toHaveCount(0);
    await moveTo(page, "/priority-map/heat-map");
    await expect(page.getByTestId("heat-table")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByTestId("heat-grid")).toHaveCount(0);
  });
});
