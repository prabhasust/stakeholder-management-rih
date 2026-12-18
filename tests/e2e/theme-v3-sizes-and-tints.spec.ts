// F-052 T004 and T006 (TS-18, TS-19; FR-003, FR-004, FR-008, FR-011, FR-022): headings take a text role, margins that
// used to follow the text size keep their measured pixels, and text on a tinted surface is the stronger colour.
// Colours and sizes are compared with the page's own custom properties, so the test holds with any theme values.
// Simulated mode, synthetic data only.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { DESIGN_SCREENS, showInBrowser, waitUntilLoaded } from "./design-screens";

async function show(page: Page, id: string): Promise<void> {
  const screen = DESIGN_SCREENS.find((candidate) => candidate.id === id)!;
  await showInBrowser(page, screen);
  await waitUntilLoaded(page, screen);
}

/**
 * The headings of a screen that are on no text role: browser bold, or a size no role has. A navigation group heading is
 * the one heading in the metadata role (theme-v3-ui.md §2): small and regular.
 */
function headingsWithNoRole(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const token = (name: string) => root.getPropertyValue(name).trim();
    const titleSizes = ["--font-size-title-1", "--font-size-title-2", "--font-size-title-3", "--font-size-small"].map(token);
    const hasRole = (heading: Element) => {
      const { fontSize, fontWeight } = getComputedStyle(heading);
      if (heading.classList.contains("nav-group-title")) return fontSize === token("--font-size-small") && fontWeight === token("--font-weight-regular");
      return titleSizes.includes(fontSize) && fontWeight === token("--font-weight-medium");
    };
    return [...document.querySelectorAll("h2, h3, h4")]
      .filter((heading) => heading.getClientRects().length > 0)
      .filter((heading) => !hasRole(heading))
      .map((heading) => `${heading.tagName} "${heading.textContent?.trim()}" ${getComputedStyle(heading).fontSize} ${getComputedStyle(heading).fontWeight}`);
  });
}

const SCREENS_WITH_HEADINGS = [
  "shell-privacy-notice", "style-guide", "register-duplicate-warning", "register-owner-picker", "register-move-dialog",
  "register-person-page", "interaction-source-panel",
];

for (const id of SCREENS_WITH_HEADINGS) {
  test(`every heading of ${id} takes a text role`, async ({ page }) => {
    await show(page, id);
    expect(await headingsWithNoRole(page)).toEqual([]);
  });
}

// ----- margins and widths that followed the text size: the pixels of evidence/layout/before.json -----

const blockMargins = (element: Locator) => element.evaluate((node) => {
  const style = getComputedStyle(node);
  return `${style.marginTop} ${style.marginBottom}`;
});

test("the privacy notice keeps the margins it had when they followed the text size", async ({ page }) => {
  await show(page, "shell-privacy-notice");
  const notice = page.getByTestId("privacy-notice");
  expect(await blockMargins(notice.locator("h2"))).toBe("0px 16.6px");
  for (const paragraph of await notice.locator("p").all()) expect(await blockMargins(paragraph)).toBe("15px 15px");
});

// No captured screen leaves a heading's margin to the browser, so one of each is put on Home.
test("a heading no rule sizes keeps the browser margin it had at 15px text", async ({ page }) => {
  await show(page, "shell-home");
  await page.getByTestId("page-area").evaluate((area) => area.insertAdjacentHTML("beforeend", "<h2 id='h2'>a</h2><h3 id='h3'>b</h3><h4 id='h4'>c</h4>"));
  expect(await blockMargins(page.locator("#h2"))).toBe("18.675px 18.675px");
  expect(await blockMargins(page.locator("#h3"))).toBe("17.55px 17.55px");
  expect(await blockMargins(page.locator("#h4"))).toBe("19.95px 19.95px");
});

test("the count column of a status row keeps its width", async ({ page }) => {
  await show(page, "shell-home");
  const columns = await page.locator(".status-row").first().evaluate((row) => getComputedStyle(row).gridTemplateColumns);
  expect(columns.split(" ").at(-1)).toBe("103.922px");
});

// ----- secondary text on a tinted surface -----

/** What a custom property resolves to as a colour, read through an element that is given it. */
function colourOf(page: Page, property: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.color = `var(${name})`;
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, property);
}

async function expectColour(page: Page, parts: Locator, property: string): Promise<void> {
  const expected = await colourOf(page, property);
  await expect(parts.first()).toBeVisible();
  for (const part of await parts.all()) await expect(part).toHaveCSS("color", expected);
}

test("both secondary lines of a selected stakeholder card are in the body colour", async ({ page }) => {
  await show(page, "register-stakeholder-card-selected");
  const card = page.locator(".people-grid-card[data-selected]");
  await expectColour(page, card.locator(".people-grid-line, .people-grid-facts"), "--color-text");
});

test("the Simulated data pill is in the body colour and keeps its name", async ({ page }) => {
  await show(page, "shell-home");
  const pill = page.getByTestId("simulated-data-marker");
  await expectColour(page, pill, "--color-text");
  await expect(pill).toHaveRole("note");
  await expect(pill).toContainText(/simulated data/i);
});

test("a selected timeline entry writes its date, type, summary and people in the body colour", async ({ page }) => {
  await show(page, "person-history");
  const withSummaryAndPeople = page.getByTestId("timeline-entry")
    .filter({ has: page.getByTestId("entry-summary") }).filter({ has: page.locator(".timeline-people") }).first();
  const id = await withSummaryAndPeople.getAttribute("data-entry-id");
  await withSummaryAndPeople.getByTestId("entry-details").click();
  const entry = page.locator(`.timeline-entry[data-entry-id="${id}"][data-selected="true"]`);
  await expectColour(page, entry.locator(".timeline-date, .timeline-type, .timeline-summary, .timeline-people li > span:not([class])"), "--color-text");
  await expect(entry.getByTestId("entry-details")).toHaveAttribute("aria-pressed", "true");
});

test("the header row of a record list is in the title colour", async ({ page }) => {
  await show(page, "register-stakeholder-list");
  await expectColour(page, page.locator(".list-table thead th"), "--component-title-text");
});

test("the header row of the people table is in the title colour", async ({ page }) => {
  await show(page, "person-history");
  await page.getByTestId("entry-details").first().click();
  await expectColour(page, page.locator(".timeline-participants thead th"), "--component-title-text");
});
