// F-051 T017, and T018 reopened by the coordinator's review of phase 1 (TS-12; FR-043, FR-056; design-system.md 12.1,
// "Before F-016 is merged"): the person page's frame. What the page says and who may see it stays with F-014's and
// F-050's specs; here only the layout is checked, in the browser, because it is about where things sit on the screen.
import { expect, test, type Locator } from "@playwright/test";
import { DESIGN_SCREENS, showScreen } from "./design-screens";

const personPage = DESIGN_SCREENS.find((screen) => screen.id === "register-person-page")!;
const organisationPage = DESIGN_SCREENS.find((screen) => screen.id === "register-organisation-page")!;

test.use({ viewport: { width: 1440, height: 900 } });

const boxOf = async (locator: Locator) => (await locator.boundingBox())!;

test("the person page has one header card, the roles line inside it, pill tabs and two columns", async ({ page }) => {
  await showScreen(page, personPage, "light");
  const person = page.getByTestId("person-page");
  const header = person.getByTestId("header-band");

  // Item 1: the large initials circle, the serif name, the status chip inside the header, and no trust strip there.
  await expect(header.getByTestId("avatar")).toHaveCSS("width", "96px");
  await expect(header.locator(".record-page-name")).toHaveCSS("font-family", /serif/);
  await expect(header.locator(".record-page-owner")).toContainText("Relationship owner: ");
  await expect(header.getByTestId("record-badges")).toBeVisible();
  await expect(header.getByRole("region", { name: "About this record" })).toHaveCount(0);

  // Item 2: the roles line is in the header card, and no button stands between the card and the tabs.
  await expect(header.getByTestId("chips-row")).toHaveCount(1);
  const headerBottom = (await boxOf(header)).y + (await boxOf(header)).height;
  const tabsTop = (await boxOf(person.getByRole("tablist"))).y;
  for (const button of await person.getByRole("button").all()) {
    const box = await button.boundingBox();
    if (box !== null) expect(box.y >= headerBottom && box.y < tabsTop, `a button between the header and the tabs: ${await button.innerText()}`).toBe(false);
  }

  await expect(person.getByRole("tab", { name: "Summary" })).toHaveAttribute("aria-selected", "true");
  const main = await boxOf(person.locator(".register-column-main"));
  const side = await boxOf(person.locator(".register-column-side"));
  expect(side.x).toBeGreaterThan(main.x + main.width);
  expect(main.width).toBeGreaterThan(side.width);
});

test("the right column has a Key facts card with the trust strip, above the Owners card", async ({ page }) => {
  await showScreen(page, personPage, "light");
  const side = page.getByTestId("person-page").locator(".register-column-side");
  const keyFacts = side.getByTestId("key-facts");
  await expect(keyFacts.getByRole("heading", { name: "Key facts" })).toBeVisible();
  await expect(keyFacts.getByRole("region", { name: "About this record" })).toBeVisible();
  const keyFactsBox = await boxOf(keyFacts);
  expect(keyFactsBox.y + keyFactsBox.height).toBeLessThan((await boxOf(side.getByTestId("owners"))).y);
});

test("the page heading is kept for screen readers only, so 'Person' is not shown above the back link", async ({ page }) => {
  await showScreen(page, personPage, "light");
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("h1")).toHaveCSS("clip-path", "inset(50%)");
  await expect(page.getByRole("link", { name: "Back to Stakeholders" })).toBeVisible();
});

test("each count tile's label fits inside its tile", async ({ page }) => {
  await showScreen(page, personPage, "light");
  for (const tile of await page.getByTestId("person-page").getByTestId("count-tile").all()) {
    const label = tile.locator(".count-tile-label");
    const fits = await label.evaluate((element) => element.scrollWidth <= element.clientWidth);
    expect(fits, await label.innerText()).toBe(true);
    const tileBox = await boxOf(tile);
    const labelBox = await boxOf(label);
    expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(tileBox.x + tileBox.width);
  }
});

test("the organisation page has the same header card and a Key facts card", async ({ page }) => {
  await showScreen(page, organisationPage, "light");
  const organisation = page.getByTestId("organisation-page");
  const header = organisation.getByTestId("header-band");
  await expect(header.locator(".record-page-name")).toHaveCSS("font-family", /serif/);
  await expect(header.locator(".record-page-owner")).toContainText("Relationship owner: ");
  await expect(header.getByTestId("record-badges")).toBeVisible();
  await expect(organisation.locator(".register-column-side").getByTestId("key-facts").getByRole("region", { name: "About this record" })).toBeVisible();
});

test("the footer is one quiet line and the acknowledgement, with Placeholder shown once", async ({ page }) => {
  await showScreen(page, personPage, "light");
  const footer = page.getByTestId("shell-footer");
  await expect(footer.getByTestId("footer-placeholder-note")).toHaveCount(1);
  // One line: the middle of every part is level with the middle of Help.
  const middleOf = async (testId: string) => { const box = await boxOf(footer.getByTestId(testId)); return box.y + box.height / 2; };
  const helpMiddle = await middleOf("footer-help");
  for (const part of ["footer-support", "footer-privacy", "footer-version"]) {
    expect(Math.abs((await middleOf(part)) - helpMiddle), part).toBeLessThan(4);
  }
});

// F-051 T022 and T024 (TS-12; FR-056): the organisation screens, the two forms and the five steps wear the theme.
const screenCalled = (id: string) => DESIGN_SCREENS.find((screen) => screen.id === id)!;
const cardRadius = async (locator: Locator) => locator.evaluate((element) => getComputedStyle(element).borderTopLeftRadius);

for (const id of ["register-organisation-list", "register-stakeholder-list"]) {
  test(`${id}: every column fits at 1280 wide, with no sideways scroll`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await showScreen(page, screenCalled(id), "light");
    const wrap = page.locator(".list-table-wrap");
    await expect(wrap.locator("tbody tr").first()).toBeVisible();
    expect(await wrap.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test("the organisation page has two columns, and its sections are cards with serif page name", async ({ page }) => {
  await showScreen(page, organisationPage, "light");
  const organisation = page.getByTestId("organisation-page");
  const main = await boxOf(organisation.locator(".register-column-main"));
  expect((await boxOf(organisation.locator(".register-column-side"))).x).toBeGreaterThan(main.x + main.width);
  // A card by what is drawn: the same corners and surface as the header card.
  const looks = (locator: Locator) => locator.evaluate((element) => { const style = getComputedStyle(element); return `${style.borderTopLeftRadius} ${style.backgroundColor}`; });
  const headerLook = await looks(organisation.getByTestId("header-band"));
  for (const title of ["Details", "Structure", "People", "Owners"]) {
    const section = organisation.getByRole("heading", { name: title, exact: true }).locator("xpath=ancestor::section[1]");
    expect(await looks(section), title).toBe(headerLook);
  }
});

for (const id of ["register-new-person-form", "register-new-organisation-form"]) {
  test(`${id}: one card, labels above 44 pixel fields, Cancel then Save at the end`, async ({ page }) => {
    await showScreen(page, screenCalled(id), "light");
    const form = page.getByTestId("record-form");
    const input = form.getByRole("textbox").first();
    expect((await boxOf(input)).height).toBeGreaterThanOrEqual(44);
    expect((await boxOf(form.locator("label").first())).y).toBeLessThan((await boxOf(input)).y);
    const cancel = await boxOf(form.getByRole("button", { name: "Cancel" }));
    const save = await boxOf(form.getByRole("button", { name: "Save" }));
    expect(cancel.x).toBeLessThan(save.x);
    expect(await cardRadius(page.locator(".theme-card").first())).not.toBe("0px");
  });
}

for (const id of ["register-archive-dialog", "register-confirm-dialog", "register-move-dialog", "register-duplicate-warning", "register-owner-picker"]) {
  test(`${id}: a modal card inside the window that keeps the focus`, async ({ page }) => {
    await showScreen(page, screenCalled(id), "light");
    const dialog = page.locator("dialog.modal-card[open]");
    await expect(dialog).toBeVisible();
    expect(await cardRadius(dialog)).not.toBe("0px");
    const box = await boxOf(dialog);
    expect(box.y + box.height).toBeLessThanOrEqual(900);
    for (let press = 0; press < 12; press += 1) {
      await page.keyboard.press("Tab");
      const outside = await dialog.evaluate((element) => document.activeElement !== document.body && !element.contains(document.activeElement));
      expect(outside, `Tab ${press + 1} left the dialog`).toBe(false);
    }
  });
}
