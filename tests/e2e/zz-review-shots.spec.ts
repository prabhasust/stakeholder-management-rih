// TEMPORARY browser review capture; delete before finishing.
import { expect, test } from "@playwright/test";
import { DESIGN_SCREENS, showScreen } from "./design-screens";

const IDS = ["register-organisation-list", "register-organisation-page", "register-new-person-form", "register-archive-dialog", "register-owner-picker", "register-duplicate-warning", "register-move-dialog"];

test.use({ viewport: { width: 390, height: 844 } });
for (const id of IDS) {
  test(`review ${id}`, async ({ page }) => {
    await showScreen(page, DESIGN_SCREENS.find((screen) => screen.id === id)!, "light");
    await expect(page.getByTestId("skeleton")).toHaveCount(0, { timeout: 20_000 });
    await page.waitForTimeout(600);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    console.log(`OVERFLOW ${id} ${overflow}`);
    await page.screenshot({ path: `test-results/review/${id}.png` });
  });
}
