// F-051 T004 and F-052 T016 (TS-02, TS-09; FR-001, FR-005, FR-006): in the running app, controls are in sentence case,
// the page title is 18px in the heading slate, the primary action is navy, the sidebar pale, and no font is requested.
import { expect, test } from "@playwright/test";
import { DESIGN_TOKENS } from "../../packages/design-tokens";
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

  // The owner's values of F-052 FR-001, FR-005 and FR-006, written out so a changed token cannot pass unnoticed.
  const title = page.getByTestId("page-title");
  await expect(title).toHaveCSS("font-size", "18px");
  await expect(title).toHaveCSS("font-weight", "500");
  await expect(title).toHaveCSS("color", "rgb(64, 84, 115)");
  await expect(title).toHaveCSS("font-family", /^system-ui, -apple-system, "Segoe UI"/);
  await expect(page.locator("body")).toHaveCSS("font-family", /^system-ui, -apple-system, "Segoe UI"/);
  await expect(page.getByRole("main").getByRole("button", { name: "New person" })).toHaveCSS("background-color", "rgb(244, 119, 33)");
  await expect(page.getByTestId("shell-navigation").locator("..")).toHaveCSS("background-color", "rgb(239, 245, 252)");
  expect(fontRequests).toEqual([]);
});

// F-051 T031 (TS-16; FR-054): the dark and contrast sets draw the themed parts with their own values.
/** A hex token value as the browser reports a computed colour. */
function asRgb(hex: string): string {
  const [red, green, blue] = [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));
  return `rgb(${red}, ${green}, ${blue})`;
}

for (const set of ["dark", "contrast"] as const) {
  test(`the ${set} set draws the sidebar and the page title with its own values`, async ({ page }) => {
    await showScreen(page, stakeholderList, set);
    const values = DESIGN_TOKENS.sets[set];
    await expect(page.getByTestId("shell-navigation").locator("..")).toHaveCSS("background-color", asRgb(values["color.sidebar.background"].value));
    await expect(page.getByTestId("page-title")).toHaveCSS("color", asRgb(values["color.text.heading"].value));
  });
}
