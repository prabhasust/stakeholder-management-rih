// F-052 T016 (TS-09; FR-001 to FR-004, FR-006, FR-026): every kind of text takes the size, weight and colour of
// contracts/theme-v3-ui.md section 2, and keeps the line box it had before (evidence/layout/before.json). Colours are
// read from the page's own custom properties. Simulated mode, synthetic data only.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { readCapture } from "../../scripts/compare-layout";
import { DESIGN_SCREENS, showInBrowser, waitUntilLoaded } from "./design-screens";
import { openAs, packRisk } from "./risk-support";

interface Role { size: string; weight: string; colour?: string }

const role = (size: number, weight: number, colour?: string): Role => ({ size: `${size}px`, weight: String(weight), colour });

const TITLE = role(18, 500, "--color-text-heading");
const HEADING = role(13, 500, "--color-text-heading");
const ROW_TITLE = role(12, 500, "--color-text-heading");
const LABEL = role(12, 500, "--color-text-heading");
const BODY = role(12, 400, "--color-text");
const META = role(11, 400, "--color-text-muted");
const SIDEBAR_META = role(11, 400, "--color-sidebar-muted");
const NUMBER = role(20, 500, "--color-text-heading");
const CHART = role(11, 400, "--color-text");
// The primary action is the orange accent with dark navy words (owner palette, FU-F052-06).
const ON_ACCENT = role(12, 500, "--color-brand-onAccent");
// The navy summary strip on Home: pale labels and white numbers, at the usual sizes.
const SUMMARY_LABEL = role(11, 400, "--color-brand-line");
const SUMMARY_NUMBER = role(20, 500, "--color-brand-onPrimary");
const CHIP = role(11, 500);

/** For each screen of the list: where a role is drawn. */
const ROLES_BY_SCREEN: Record<string, ReadonlyArray<readonly [selector: string, expected: Role]>> = {
  "shell-home": [
    ["[data-testid='page-title']", TITLE], [".section-title", HEADING], [".shell-sidebar .shell-app-name", HEADING],
    [".sidebar-tagline", SIDEBAR_META], [".nav-collapse", SIDEBAR_META], [".sidebar-user-role", SIDEBAR_META],
    [".nav-link:not(.nav-current) .nav-label", role(12, 400, "--color-sidebar-text")],
    [".shell-header .breadcrumb span", BODY], [".shell-header .breadcrumb strong", BODY], [".header-search-key", META],
    [".button-primary", ON_ACCENT], [".kpi dt", SUMMARY_LABEL], [".kpi dd", SUMMARY_NUMBER], [".status-row > span", CHART],
    [".status-row > strong", CHART], ["[data-testid='footer-version']", META], [".home-help", META],
    [".empty-note", META], [".count-total", META],
  ],
  // Secondary lines are metadata wherever they are (FR-001, FR-003).
  "shell-sign-in": [[".sign-in-purpose", META]],
  "register-stakeholder-list": [["[data-testid='result-count']", META], ["[data-testid='list-showing']", META]],
  "register-stakeholder-cards": [[".people-grid-line", META], [".people-grid-facts", META]],
  "register-stakeholder-panel": [
    [".list-table thead th", LABEL], ["[data-testid='stakeholder-organisation']", BODY], [".list-table tbody th a", ROW_TITLE],
    [".panel-name", ROW_TITLE], [".panel-facts dt", META], [".filter-pills-label", LABEL],
  ],
  "register-person-page": [
    // The small label over the record sits on the page ground, so it takes the title colour, not the muted one (design-system.md 12.7).
    [".record-page-name", TITLE], ["[data-testid='page-title']", role(11, 400, "--color-text-heading")], [".record-tab[aria-selected='true']", LABEL],
    [".record-tab[aria-selected='false']", LABEL], [".count-tile-number", NUMBER], [".count-tile-label", META],
    [".button-secondary:not([data-testid='header-ask'])", LABEL], [".button-primary", ON_ACCENT], [".chip", CHIP],
    [".record-page-header > .avatar", role(20, 500)], ["[data-testid='owners'] h3", HEADING],
    [".record-page-line", META], [".record-page-owner", META],
  ],
  "register-new-person-form": [
    [".form-section-title", HEADING], ["label.form-label", LABEL], ["form input:not([type='checkbox']):not([type='radio'])", BODY],
    ["form select", BODY], [".form-hint", META],
  ],
  "register-new-person-form-error": [[".form-error", role(12, 400, "--color-status-risk")]],
  // The status line sits on the page ground, where muted text is under 4.5:1, so it takes the body colour (design-system.md 12.7).
  "framework-record": [[".record-header-name", TITLE], ["[data-testid='record-status-words']", CHART]],
  "style-guide": [
    [".header-band-who .avatar", role(20, 500)], [".header-band-line", META], [".card-metadata", META],
    [".profile-card-line", META], [".conversation-preview", META], [".conversation-time", META], [".trust-strip", META],
    [".style-guide-note", META],
  ],
  "framework-list": [[".filter-select label", LABEL], ["[data-testid='list-showing']", META]],
  // A dialog's title and its field labels (FR-003).
  "register-owner-picker": [["[role='dialog'] .register-panel-title", HEADING]],
  "register-move-dialog": [["[role='dialog'] .register-panel-title", HEADING]],
  "risk-escalate-dialog": [["[role='dialog'] .register-panel-title", HEADING], [".risk-choices > legend", LABEL]],
  "risk-clear-escalation-dialog": [["[role='dialog'] .register-panel-title", HEADING], [".risk-field > label", LABEL]],
  "risk-add-person-dialog": [["[role='dialog'] .register-panel-title", HEADING], [".risk-field > label", LABEL]],
  "person-history": [[".timeline-filters label", LABEL],[".timeline-entry:not([data-selected='true']) .timeline-type", META]],
};

/** The custom property's colour, read through an element that is given it. */
function colourOf(page: Page, property: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = document.body.appendChild(document.createElement("span"));
    probe.style.color = `var(${name})`;
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, property);
}

/** The name the layout capture gives an element (tag, classes, test id), so its base line box can be looked up. */
const captureName = (element: Locator) => element.evaluate((node) => {
  const classes = [...node.classList].map((name) => `.${name}`).join("");
  const testId = node.getAttribute("data-testid");
  return `${node.tagName.toLowerCase()}${classes}${testId === null ? "" : `[${testId}]`}`;
});

/** The line boxes elements of this name had on this screen before theme version 3. */
function baseLineBoxes(screen: string, viewport: string, name: string): number[] {
  const record = readCapture("specs/052-theme-version-3-light/evidence/layout/before.json").records
    .find((candidate) => candidate.route === screen && candidate.viewport === viewport && candidate.density === "comfortable");
  return (record?.elements ?? []).filter((element) => element.selector === name && element.lineBox > 0).map((element) => element.lineBox);
}

async function show(page: Page, id: string): Promise<void> {
  const screen = DESIGN_SCREENS.find((candidate) => candidate.id === id)!;
  await showInBrowser(page, screen);
  await waitUntilLoaded(page, screen);
}

async function expectRole(page: Page, screen: string, selector: string, expected: Role): Promise<void> {
  const element = page.locator(selector).filter({ visible: true }).first();
  await expect.soft(element, selector).toHaveCSS("font-size", expected.size);
  await expect.soft(element, selector).toHaveCSS("font-weight", expected.weight);
  if (expected.colour !== undefined) await expect.soft(element, selector).toHaveCSS("color", await colourOf(page, expected.colour));
  const viewport = page.viewportSize()!;
  const before = baseLineBoxes(screen, `${viewport.width}x${viewport.height}`, await captureName(element));
  if (before.length === 0) return;
  const lineBox = await element.evaluate((node) => Math.round(parseFloat(getComputedStyle(node).lineHeight) * 100) / 100);
  expect.soft(before.some((height) => Math.abs(height - lineBox) < 0.1), `${selector}: line box ${lineBox}, before ${before[0]}`).toBe(true);
}

/** The elements written in a weight heavier than medium. */
const heavyText = (page: Page) => page.evaluate(() => [...document.body.querySelectorAll("*")]
  .filter((element) => element.getClientRects().length > 0 && Number(getComputedStyle(element).fontWeight) > 500)
  .map((element) => `${element.tagName} ${element.className}`));

test.describe("at 1440", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  for (const [screen, roles] of Object.entries(ROLES_BY_SCREEN)) {
    test(`${screen}: each kind of text takes its role and keeps its line box`, async ({ page }) => {
      await show(page, screen);
      for (const [selector, expected] of roles) await expectRole(page, screen, selector, expected);
      expect(await heavyText(page), "no text is heavier than medium").toEqual([]);
    });
  }

  test("a secondary button is white with an edge, and the primary keeps its dark navy label on the darker orange", async ({ page }) => {
    await show(page, "register-person-page");
    const secondary = page.locator(".record-page-header ~ * .button-secondary, .button-secondary:not([data-testid='header-ask'])").first();
    await expect(secondary).toHaveCSS("background-color", await colourOf(page, "--color-surface"));
    await expect(secondary).toHaveCSS("border-top-width", "1px");
    await expect(secondary).toHaveCSS("border-top-color", await colourOf(page, "--component-button-secondary-border"));
    const primary = page.locator(".button-primary").first();
    await primary.hover();
    await expect(primary).toHaveCSS("background-color", await colourOf(page, "--color-brand-accentHover"));
    await expect(primary).toHaveCSS("color", await colourOf(page, "--color-brand-onAccent"));
  });

  // No seeded person has a role seen, so one role chip is put in the panel. 19.11px is the chip's base line box.
  test("a role chip in the panel is 11px medium and keeps its line box", async ({ page }) => {
    await show(page, "register-stakeholder-panel");
    await page.locator(".panel-body").evaluate((body) => {
      body.insertAdjacentHTML("beforeend", "<span class='panel-chips'><span class='panel-chip'>Adviser</span></span>");
    });
    const chip = page.locator(".panel-chip");
    await expect(chip).toHaveCSS("font-size", "11px");
    await expect(chip).toHaveCSS("font-weight", "500");
    await expect(chip).toHaveCSS("line-height", "19.11px");
  });

  test("the count bars sit on the progress track", async ({ page }) => {
    await show(page, "shell-home");
    await expect(page.locator(".status-track").first()).toHaveCSS("background-color", await colourOf(page, "--component-progress-track"));
  });

  // The cells are tinted as the status chips are, so each is written in the ink of its tint. 29.4px and 19.11px are
  // the line boxes F-023 drew them with before this theme (20px and 13px text at 1.47).
  test("a Home risk matrix cell has a 20px count and an 11px band word in its ink, and keeps its line boxes", async ({ page }) => {
    await openAs(page, "lead", "/");
    const matrix = page.getByTestId("home-open-risks");
    await expect(matrix.getByRole("listitem")).toHaveCount(25);
    for (const [tone, ink] of [["good", "good"], ["cooling", "warn"], ["risk", "bad"]]) {
      const cell = matrix.locator(`.risk-cell.home-tone-${tone}`).first();
      const colour = await colourOf(page, `--component-chip-ink-${ink}`);
      for (const [part, size, weight, lineBox] of [["count", "20px", "500", "29.4px"], ["band", "11px", "400", "19.11px"]]) {
        const text = cell.locator(`.risk-cell-${part}`);
        await expect(text).toHaveCSS("font-size", size);
        await expect(text).toHaveCSS("font-weight", weight);
        await expect(text).toHaveCSS("line-height", lineBox);
        await expect(text).toHaveCSS("color", colour);
      }
    }
    // Every seeded cell has a band, so one is turned into a cell without a tint: its count is a plain number.
    const plain = matrix.locator(".risk-cell").first();
    await plain.evaluate((cell) => cell.setAttribute("class", "risk-cell home-tone-card"));
    await expect(plain.locator(".risk-cell-count")).toHaveCSS("color", await colourOf(page, "--color-text-heading"));
  });

  test("the register matrix has no text heavier than medium, and its axis words are metadata size", async ({ page }) => {
    await openAs(page, "lead", "/risks?view=matrix");
    await expect(page.locator(".risk-matrix-cell")).toHaveCount(25);
    await expect(page.locator(".risk-matrix-axis").first()).toHaveCSS("font-size", "11px");
    await expect(page.locator(".risk-matrix-count").first()).toHaveCSS("font-weight", "500");
    expect(await heavyText(page)).toEqual([]);
  });

  test("the lines of a hover card are metadata", async ({ page }) => {
    await show(page, "register-stakeholder-list");
    await page.getByTestId("stakeholder-list").getByRole("link").first().hover();
    await expectRole(page, "register-stakeholder-list", ".preview-line", META);
  });

  test("a pager's buttons keep the button label role", async ({ page }) => {
    await show(page, "register-stakeholder-list");
    await expectRole(page, "register-stakeholder-list", "[data-testid='list-pager'] button", LABEL);
  });

  test("the labels of a risk page are metadata", async ({ page }) => {
    await show(page, "risk-page");
    for (const selector of [".risk-facts dt", ".risk-details dt"]) await expectRole(page, "risk-page", selector, META);
  });
});

/** Every field a person types in or chooses from, on the screen as it stands. */
async function expectFieldSize(page: Page, size: string): Promise<void> {
  const fields = page.locator("input:not([type='checkbox']):not([type='radio']), select, textarea").filter({ visible: true });
  await expect(fields.first()).toBeVisible();
  for (const field of await fields.all()) await expect(field).toHaveCSS("font-size", size);
}

for (const { width, height, size } of [{ width: 1440, height: 900, size: "12px" }, { width: 390, height: 844, size: "16px" }]) {
  test.describe(`fields at ${width}`, () => {
    test.use({ viewport: { width, height } });

    for (const screen of ["register-new-person-form", "register-stakeholder-list", "shell-command-palette"]) {
      test(`${screen}: fields are ${size} and keep their height`, async ({ page }) => {
        await show(page, screen);
        await expectFieldSize(page, size);
        const heights = await page.locator("form input[type='text'], form select").filter({ visible: true })
          .evaluateAll((fields) => fields.map((field) => field.getBoundingClientRect().height));
        for (const fieldHeight of heights) expect(fieldHeight).toBe(44);
      });
    }
  });
}

test.describe("a note box on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  // FR-026, SC-011: smaller than 16px and an iPhone zooms the page when the box takes focus.
  test("the clear escalation note is 16px", async ({ page }) => {
    await openAs(page, "lead", `/risks/${packRisk("RSK-ESC-ELT").id}`);
    await page.getByRole("button", { name: "Clear escalation", exact: true }).first().click();
    await expect(page.getByTestId("risk-clear-dialog").locator("textarea")).toHaveCSS("font-size", "16px");
  });
});

test.describe("titles on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("the page title and the record name are 18px, and the record initials 11px", async ({ page }) => {
    await show(page, "register-person-page");
    await expectRole(page, "register-person-page", ".record-page-name", TITLE);
    await expect(page.locator(".record-page-header > .avatar")).toHaveCSS("font-size", "11px");
  });

  test("a list page's title is 18px", async ({ page }) => {
    await show(page, "register-stakeholder-list");
    await expectRole(page, "register-stakeholder-list", "[data-testid='page-title']", TITLE);
  });
});

test("the collapsed menu button is 11px", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await show(page, "shell-home");
  await page.getByTestId("nav-collapse").click();
  await expect(page.getByTestId("nav-collapse")).toHaveCSS("font-size", "11px");
});
