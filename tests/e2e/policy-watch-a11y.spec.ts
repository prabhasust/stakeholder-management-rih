// F-045 T100 (T-A11Y-01, T-KBD-01; NFR-UX-04, NFR-UX-09, NFR-UX-10, FR-015): every screen and state of W1 to W5 that a started system can bring up has no serious or
// critical axe finding at 1440, 1024 and 390 px (WCAG 2.1 A and AA); every action is reached by Tab; a dialog traps focus and gives it back; a list row is a link.
// The words of the messages (T-UX-01) are `tests/unit/policy-watch/messages.test.ts`, which needs no browser.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { q4User, signInAndOpen, startWatchRead, WATCH_SCREENS } from "./policy-watch-screens";
import { moveTo, signInAsSeeded } from "./framework-support";

async function seriousFindings(page: Page, label: string): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  return results.violations
    .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
    .flatMap((violation) => violation.nodes.map((node) => `${label}: ${violation.id} at ${node.target.join(" ")}: ${node.failureSummary ?? violation.help}`));
}

for (const width of [1440, 1024, 390]) {
  test.describe(`at ${width} pixels`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const screen of WATCH_SCREENS) {
      test(`nfr_ux_04 ${screen.id} has no serious or critical axe finding at ${width}`, async ({ page }) => {
        await signInAndOpen(page, screen);
        expect(await seriousFindings(page, `${screen.id} at ${width}`)).toEqual([]);
      });
    }
  });
}

test.describe("keyboard (T-KBD-01)", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("nfr_ux_09 a list row is a link: the keyboard opens it", async ({ page }) => {
    await startWatchRead(page);
    await signInAsSeeded(page, q4User());
    await moveTo(page, "/policy-watch");
    const row = page.getByTestId("watch-row").first();
    await expect(row).toBeVisible({ timeout: 30_000 });
    const link = row.getByRole("link").first();
    await link.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("policy-watch-item")).toBeVisible({ timeout: 30_000 });
  });

  test("nfr_ux_09 every action of the item page is reached by Tab", async ({ page }) => {
    const screen = WATCH_SCREENS.find((candidate) => candidate.id === "w2-consultation-q4")!;
    await signInAndOpen(page, screen);
    for (const name of ["Link by hand", "Record a submission receipt"]) {
      const button = page.getByRole("button", { name });
      await expect(button).toBeVisible();
      let reached = false;
      for (let presses = 0; presses < 80 && !reached; presses += 1) {
        await page.keyboard.press("Tab");
        reached = await button.evaluate((element) => element === document.activeElement);
      }
      expect(reached, `${name} is reached by Tab`).toBe(true);
    }
  });

  test("nfr_ux_10 a dialog keeps focus inside and gives it back to the button that opened it", async ({ page }) => {
    const screen = WATCH_SCREENS.find((candidate) => candidate.id === "w4-link-by-hand")!;
    await signInAndOpen(page, screen);
    const dialog = page.getByTestId("watch-link-dialog");
    for (let presses = 0; presses < 12; presses += 1) {
      await page.keyboard.press("Tab");
      // A native modal dialog hands Tab to the browser at its last control, so focus may sit on the body for one press; what must never happen is
      // focus on page content behind the dialog (the rule f022-keyboard.spec.ts uses for the other modal cards).
      const behind = await dialog.evaluate((element) => document.activeElement !== document.body && !element.contains(document.activeElement));
      expect(behind, `Tab ${presses + 1} stays out of the page behind the dialog`).toBe(false);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(page.locator(":focus")).toHaveText("Link by hand");
  });
});
