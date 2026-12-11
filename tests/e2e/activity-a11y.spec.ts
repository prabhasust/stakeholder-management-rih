// F-035 T071 (TS-23; NFR-002, NFR-UX-01, NFR-UX-03, NFR-UX-05, NFR-UX-06, SC-010): the activity screens meet WCAG 2.1 AA.
// axe (wcag2a, wcag2aa, wcag21a, wcag21aa) finds no serious or critical issue on the feed, the Following list, a record's Activity
// tab and the open colleague picker, at 1280, 1024 and 375 px; the page does not scroll sideways; the picker is reached and used by
// keyboard with a visible focus. Colour contrast is part of axe's rules, in the page's current theme.
// Not covered here (see implementation-notes.md): the light, dark and contrast themes one by one, and the named contrast ratios of
// the system surface, badge and toggle (axe's contrast rule runs in the default theme only).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { moveTo, readerOf, seedRows, signInAsSeeded } from "./framework-support";

const WIDTHS = [1280, 1024, 375] as const;
const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];

function anOrganisationAndReader(): { user: string; id: string } {
  for (const row of seedRows("accounts")) {
    const id = String(row.accountid);
    const user = readerOf(id);
    if (user !== undefined) return { user, id };
  }
  throw new Error("No seeded organisation has a reader.");
}

async function seriousIssues(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page }).withTags(RULES).analyze();
  return result.violations.filter((one) => one.impact === "serious" || one.impact === "critical").map((one) => `${one.id}: ${one.nodes.map((node) => node.target.join(" ")).join(" | ")}`);
}

async function noSidewaysScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "the page does not scroll sideways").toBeLessThanOrEqual(1);
}

for (const width of WIDTHS) {
  test.describe(`at ${width} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("nfr_002 the feed and the Following list have no serious or critical axe issue", async ({ page }) => {
      const { user } = anOrganisationAndReader();
      await signInAsSeeded(page, user);
      for (const path of ["/feed", "/feed/following"]) {
        await moveTo(page, path);
        await page.locator("[data-testid='feed-list'], [data-testid='feed-empty'], main").first().waitFor({ timeout: 20_000 });
        await page.waitForLoadState("networkidle");
        expect(await seriousIssues(page), path).toEqual([]);
        await noSidewaysScroll(page);
      }
    });

    test("nfr_002 a record's Activity tab and the open picker have no serious or critical axe issue", async ({ page }) => {
      const { user, id } = anOrganisationAndReader();
      await signInAsSeeded(page, user);
      await moveTo(page, `/stakeholders/organisations/${id}`);
      await page.getByRole("tab", { name: "Activity" }).click({ timeout: 20_000 });
      await page.locator("[data-testid='record-activity-list'], [data-testid='record-activity-empty']").first().waitFor({ timeout: 20_000 });
      expect(await seriousIssues(page), "the Activity tab").toEqual([]);
      await noSidewaysScroll(page);

      await page.getByRole("button", { name: "Mention a colleague" }).click();
      const dialog = page.getByTestId("mention-dialog");
      await expect(dialog).toBeVisible();
      await dialog.getByRole("combobox").fill("sy");
      await expect(dialog.getByRole("option").first()).toBeVisible({ timeout: 10_000 });
      expect(await seriousIssues(page), "the picker with options open").toEqual([]);
      await noSidewaysScroll(page);
    });
  });
}

test.describe("keyboard", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test("nfr_002 the picker takes focus when it opens and the focused control has a visible outline", async ({ page }) => {
    const { user, id } = anOrganisationAndReader();
    await signInAsSeeded(page, user);
    await moveTo(page, `/stakeholders/organisations/${id}`);
    await page.getByRole("button", { name: "Mention a colleague" }).click();
    const dialog = page.getByTestId("mention-dialog");
    await expect(dialog).toBeVisible();
    // The dialog's heading takes focus when it opens (ModalCard); the first Tab reaches the search box, and with nothing chosen
    // Send is off, so the next Tab reaches Cancel, still inside the dialog.
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("combobox")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
    const outline = await page.evaluate(() => {
      const style = getComputedStyle(document.activeElement as Element);
      return { width: parseFloat(style.outlineWidth), style: style.outlineStyle, shadow: style.boxShadow };
    });
    expect(outline.style !== "none" && outline.width > 0 || outline.shadow !== "none", "the focused control shows a focus ring").toBe(true);
  });
});
