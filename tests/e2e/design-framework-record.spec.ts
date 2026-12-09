// F-051 FR-049 (coordinator's picture review, 7 Dec 2026): the framework record page wears the theme as the person page
// does. Its title is the theme's title family (no serif since F-052), and its timeline and assistant columns sit on
// cards, not on the page background. The page exists in simulated mode only. Synthetic data only.
import { expect, test } from "@playwright/test";
import { DESIGN_SCREENS, showInBrowser, waitUntilLoaded } from "./design-screens";

test.use({ viewport: { width: 1440, height: 900 } });

test("the record title takes the title family and the timeline and assistant columns are cards", async ({ page }) => {
  await showInBrowser(page, DESIGN_SCREENS.find((screen) => screen.id === "framework-record")!);
  await waitUntilLoaded(page);

  const tokens = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement("div"));
    probe.style.fontFamily = "var(--component-type-display-family)";
    probe.style.backgroundColor = "var(--component-card-background)";
    probe.style.borderRadius = "var(--component-card-radius)";
    const style = getComputedStyle(probe);
    const result = { display: style.fontFamily, card: style.backgroundColor, radius: style.borderTopLeftRadius };
    probe.remove();
    return result;
  });

  await expect(page.getByTestId("record-name")).toHaveCSS("font-family", tokens.display);
  await expect(page.getByTestId("record-name")).toHaveCSS("font-family", /^system-ui/);
  for (const column of ["summary-column-timeline", "summary-column-assistant"]) {
    await expect(page.getByTestId(column)).toHaveCSS("background-color", tokens.card);
    await expect(page.getByTestId(column)).toHaveCSS("border-top-left-radius", tokens.radius);
  }
});
