// F-051 T017 (TS-12; FR-043, FR-056; design-system.md 12.1): the person page's frame. What the page says and who may
// see it stays with F-014's and F-050's specs; here only the new look is checked.
import { expect, test } from "@playwright/test";
import { DESIGN_SCREENS, showScreen } from "./design-screens";

const personPage = DESIGN_SCREENS.find((screen) => screen.id === "register-person-page")!;

test.use({ viewport: { width: 1440, height: 900 } });

test("the person page has a large initials circle, a serif name, pill tabs and two columns", async ({ page }) => {
  await showScreen(page, personPage, "light");
  const person = page.getByTestId("person-page");
  const band = person.getByTestId("header-band");
  await expect(band.getByTestId("avatar")).toHaveCSS("width", "96px");
  await expect(band.locator(".header-band-name")).toHaveCSS("font-family", /serif/);
  await expect(band.getByRole("region", { name: "About this record" })).toBeVisible();
  await expect(person.getByRole("tab", { name: "Summary" })).toHaveAttribute("aria-selected", "true");
  const main = (await person.locator(".register-column-main").boundingBox())!;
  const side = (await person.locator(".register-column-side").boundingBox())!;
  expect(side.x).toBeGreaterThan(main.x + main.width);
  expect(main.width).toBeGreaterThan(side.width);
});
