// F-030 T031 (T-AXE-01; NFR-UX-05, NFR-UX-06): the briefing screens pass the automated WCAG 2.1 AA checks at a desktop, a small laptop and a phone width,
// in the form, the pack, the opened side panel and the preview.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { moveTo } from "./framework-support";
import { openableEntries, openPack, openPackPage, showEvidence } from "./briefing-support";

async function expectNoViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const findings = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}`));
  expect(findings, label).toEqual([]);
}

for (const [width, height] of [[1440, 900], [1024, 768], [390, 844]] as const) {
  test.describe(`at ${width} px`, () => {
    test.use({ viewport: { width, height } });

    test("T-AXE-01 the Briefings page and the filter form", async ({ page }) => {
      const entry = openableEntries()[0];
      await openPackPage(page, entry);
      await expectNoViolations(page, "filter form");
      await moveTo(page, "/briefings");
      await expect(page.getByTestId("briefing-issues")).toBeVisible();
      await expect(page.getByText("Loading")).toHaveCount(0);
      await expectNoViolations(page, "Briefings page");
    });

    test("T-AXE-01 the pack, its side panel and the preview", async ({ page }) => {
      await openPack(page, openableEntries()[0]);
      await expectNoViolations(page, "pack");
      await showEvidence(page);
      await expectNoViolations(page, "side panel");
      await page.getByRole("button", { name: "Preview" }).click();
      await expect(page.getByTestId("briefing-preview")).toBeVisible();
      await expectNoViolations(page, "preview");
    });

    test("NFR-UX-06 the page does not scroll sideways", async ({ page }) => {
      await openPack(page, openableEntries()[0]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
    });
  });
}
