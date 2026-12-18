// F-034 T039 (T-AUX-01, T-AUX-02; NFR-UX-01, NFR-UX-04, NFR-UX-05, FR-029, FR-030, US7-s3, US7-s4): the administration screens
// and the access report page.
// - T-AUX-01: axe (WCAG 2.1 AA) reports no violation in every named state, at 1440, 768 and 390 pixels wide.
// - T-AUX-02: the admin area works from the keyboard alone: Tab reaches a section tab, the keys open the next section, and the
//   focused control shows an outline.
// A state that stays loading is not scanned (nothing to read yet); its picture is taken by admin-screenshots.spec.ts.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { showScreen, type DesignScreen } from "./design-screens";
import { ADMIN_STATES, userOfState } from "./admin-screen-states";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
const WIDTHS = [{ width: 1440, height: 900 }, { width: 768, height: 1024 }, { width: 390, height: 844 }] as const;

for (const state of ADMIN_STATES.filter((candidate) => candidate.loading !== true)) {
  const screen: DesignScreen = { id: state.id, row: state.row, states: [state.state], feature: "F-034", user: userOfState(state), open: state.open, userMenuCovered: state.menuCovered };
  for (const viewport of WIDTHS) {
    test(`t_aux_01 ${state.id} at ${viewport.width}: axe reports no WCAG 2.1 AA violation`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await showScreen(page, screen, "light");
      const result = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
      expect(result.violations.map((violation) => `${violation.id}: ${violation.nodes.length}`)).toEqual([]);
    });
  }
}

test("t_aux_02 the admin area is used from the keyboard: Tab reaches a section tab, the arrow and Enter open another section", async ({ page }) => {
  await page.setViewportSize(WIDTHS[0]);
  const area = ADMIN_STATES.find((state) => state.id === "admin-settings-all-cards")!;
  await showScreen(page, { id: area.id, row: area.row, states: [area.state], feature: "F-034", user: userOfState(area), open: async (shown) => {
    await shown.evaluate(() => { window.history.pushState({}, "", "/admin/reference-lists"); window.dispatchEvent(new PopStateEvent("popstate")); });
    await expect(shown.getByTestId("reference-lists-section")).toBeVisible();
  } }, "light");
  let onTab = false;
  for (let press = 0; press < 60 && !onTab; press += 1) {
    await page.keyboard.press("Tab");
    onTab = await page.evaluate(() => document.activeElement?.getAttribute("role") === "tab");
  }
  expect(onTab, "a section tab takes the keyboard focus").toBe(true);
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
  expect(outline).not.toBe("none");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("admin-settings-section")).toBeVisible();
});
