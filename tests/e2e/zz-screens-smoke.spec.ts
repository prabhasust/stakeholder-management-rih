// Temporary: every entry opens, twice. Deleted before the task is ticked.
import { test } from "@playwright/test";
import { DESIGN_SCREENS, reshowScreen, showScreen } from "./design-screens";

test.use({ viewport: { width: 1280, height: 900 } });

for (const screen of DESIGN_SCREENS) {
  test(`opens ${screen.id}`, async ({ page }) => {
    await showScreen(page, screen, "light");
    if (screen.user === null) await showScreen(page, screen, "dark");
    else await reshowScreen(page, screen, "dark");
    await page.screenshot({ path: `test-results-smoke/${screen.id}.png` });
  });
}
