// F-051 T026 (TS-13; FR-056, FR-058): the style guide and the framework proving pages wear the theme, and the "Use the
// theme" section follows the page's value set and spacing controls. Who may open the style guide stays with F-050's
// style-guide-access.spec.ts, which `npm run test:e2e:mode-live` also runs.
import { expect, test, type Page } from "@playwright/test";
import { DESIGN_SCREENS, showScreen } from "./design-screens";

const screenCalled = (id: string) => DESIGN_SCREENS.find((screen) => screen.id === id)!;

test.use({ viewport: { width: 1440, height: 900 } });

const cardSurface = (page: Page) => page.getByTestId("section-theme").locator(".theme-card").first()
  .evaluate((element) => getComputedStyle(element).backgroundColor);

test("the style guide has the page title in the interface family and its controls in a card", async ({ page }) => {
  await showScreen(page, screenCalled("style-guide"), "light");
  await expect(page.getByTestId("section-theme")).toBeVisible();
  await expect(page.locator("h1")).toHaveCSS("font-family", /^system-ui/);
  await expect(page.locator(".theme-card", { has: page.getByRole("form", { name: "Style guide controls" }) })).toBeVisible();
});

test("Use the theme changes with the value set and the spacing controls", async ({ page }) => {
  await showScreen(page, screenCalled("style-guide"), "light");
  const surfaces = new Set<string>();
  for (const set of ["Light", "Dark", "Contrast"]) {
    await page.getByRole("radiogroup", { name: "Value set" }).getByLabel(set).check();
    surfaces.add(await cardSurface(page));
  }
  expect(surfaces.size, "light and dark draw the card differently").toBeGreaterThan(1);

  const card = page.getByTestId("section-theme").locator(".theme-card").first();
  const padding = () => card.evaluate((element) => parseFloat(getComputedStyle(element).paddingTop));
  const comfortable = await padding();
  await page.getByRole("radiogroup", { name: "Density" }).getByLabel("Compact").check();
  expect(await padding()).toBeLessThan(comfortable);
});

for (const id of ["framework-list", "framework-record", "framework-organisation-page"]) {
  test(`${id}: a themed page with at least one card`, async ({ page }) => {
    await showScreen(page, screenCalled(id), "light");
    await expect(page.locator(".theme-page")).toBeVisible();
    // The list's controls are a shared Card; a record page's header is the record block's own card.
    await expect(page.locator(".theme-page .theme-card, .theme-page [data-testid='record-header']").first()).toBeVisible();
  });
}
