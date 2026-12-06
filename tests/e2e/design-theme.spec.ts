// F-051 T004 (TS-02; FR-032, FR-033, FR-053; SC-013): in the running app, controls are in sentence case, the page title
// is 24 px medium in the brand colour, and no font file or font service is requested.
import { expect, test } from "@playwright/test";
import { DESIGN_SCREENS, showScreen } from "./design-screens";

const stakeholderList = DESIGN_SCREENS.find((screen) => screen.id === "register-stakeholder-list")!;

test("buttons and menu items are in sentence case, and their text is as written", async ({ page }) => {
  await showScreen(page, stakeholderList, "light");
  const newPerson = page.getByRole("main").getByText("New person", { exact: true }).first();
  await expect(newPerson).toHaveCSS("text-transform", "none");

  const toggle = page.getByTestId("view-toggle").getByRole("button").first();
  await expect(toggle).toHaveCSS("text-transform", "none");

  await page.getByRole("button", { name: /^User menu/ }).click();
  await expect(page.getByRole("menuitem", { name: "Sign out" })).toHaveCSS("text-transform", "none");
});

test("the page title uses the type tokens and no font is fetched", async ({ page }) => {
  const fontRequests: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "font" || /fonts\.(googleapis|gstatic)/.test(request.url())) fontRequests.push(request.url());
  });
  await showScreen(page, stakeholderList, "light");

  const title = page.getByTestId("page-title");
  await expect(title).toHaveCSS("font-size", "24px");
  await expect(title).toHaveCSS("font-weight", "500");
  await expect(title).toHaveCSS("color", "rgb(15, 110, 86)");
  await expect(page.locator("body")).toHaveCSS("font-family", /^system-ui, -apple-system, "Segoe UI"/);
  expect(fontRequests).toEqual([]);
});
