// F-051 T019 (FR-043, FR-044, FR-045; SC-015, SC-017): the pictures the owner's review starts from. The stakeholder
// list and its detail panel in every state, and the person page. Run with FAMILIES_SHOTS=phase1; without it every test
// here is skipped, so a normal run writes nothing. Synthetic data only.
import { mkdirSync, readdirSync } from "node:fs";
import { expect, test, type Page, type Route } from "@playwright/test";
import { DESIGN_SCREENS } from "./design-screens";
import { moveTo, signInAsSeeded } from "./framework-support";
import { acceptPrivacyNoticeIfShown } from "./support";

const stage = process.env.FAMILIES_SHOTS;
const folder = `specs/051-design-system-families-for/evidence/${stage}`;
const USER = DESIGN_SCREENS.find((screen) => screen.id === "register-stakeholder-list")!.user!;
const WIDE = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };
const SANITY = { width: 1024, height: 768 };
/**
 * 10 states in light at two sizes, the list and the panel in dark and contrast at two sizes, 2 at 1024, and (T018,
 * coordinator review) the organisation page and the person page scrolled to its foot, at 1440.
 */
const IMAGE_COUNT = 32;

test.skip(stage !== "phase1", "Set FAMILIES_SHOTS=phase1 to take the review pictures.");
test.describe.configure({ mode: "serial" });

type Theme = "light" | "dark" | "contrast";

/** Light is the ordinary browser frame; dark and contrast come from the Teams theme value (F-010 FR-028). */
async function signIn(page: Page, theme: Theme): Promise<void> {
  await page.goto(theme === "light" ? "/" : `/?host=teams&theme=${theme}`);
  await signInAsSeeded(page, USER);
  await acceptPrivacyNoticeIfShown(page);
}

const list = (page: Page) => page.getByTestId("stakeholder-list");
const rows = (page: Page) => list(page).locator("[data-stakeholder-id]");

async function openList(page: Page): Promise<void> {
  await moveTo(page, "/stakeholders");
  // A picture is of the finished page, not a speed check (WVR-PERF-01): the local list can take about 6 s while its
  // three filter-option reads run beside it, so wait up to 15 s for the first row.
  await expect(rows(page).first()).toBeVisible({ timeout: 15_000 });
  // The filters arrive after the rows; the picture is of the finished page.
  await expect(list(page).getByTestId("list-filters")).toBeVisible();
}

async function openPanel(page: Page): Promise<void> {
  await rows(page).first().locator("td").first().click();
  await expect(page.getByTestId("detail-panel").getByTestId("kpi-strip")).toBeVisible();
}

const shot = async (page: Page, name: string, fullPage = false): Promise<void> => {
  await page.mouse.move(0, 0);
  await page.screenshot({ path: `${folder}/${name}.png`, fullPage, animations: "disabled" });
};

/** Answers the list's own request in a chosen way; the filter choices (100 a page) and the page itself go through. */
async function holdList(page: Page, answer: (route: Route) => Promise<void> | void): Promise<void> {
  await page.route("**/stakeholders**", async (route) => {
    const request = route.request();
    if (request.resourceType() !== "fetch" || request.url().includes("pageSize=100")) return route.continue();
    await answer(route);
  });
}

test.beforeAll(() => mkdirSync(folder, { recursive: true }));

for (const [size, viewport] of [["1440", WIDE], ["390", PHONE]] as const) {
  test(`light at ${size}: the list, the panel, keyboard focus and the person page`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await signIn(page, "light");
    await openList(page);
    await shot(page, `list-table-light-${size}`);

    await list(page).getByTestId("view-toggle").getByRole("button", { name: "Cards", exact: true }).click();
    await shot(page, `list-cards-light-${size}`);
    await list(page).getByTestId("view-toggle").getByRole("button", { name: "Table", exact: true }).click();

    // Keyboard: the arrow keys leave a ring on a row; Enter opens the panel and moves focus into it.
    await rows(page).first().focus();
    await page.keyboard.press("ArrowDown");
    await shot(page, `focus-row-light-${size}`);
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("detail-panel").getByTestId("kpi-strip")).toBeVisible();
    await page.keyboard.press("Tab");
    await shot(page, `focus-panel-light-${size}`);
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("detail-panel")).toHaveCount(0);

    await openPanel(page);
    await shot(page, `panel-light-${size}`);
    await page.getByTestId("detail-panel").getByRole("button", { name: "Open full record" }).click();
    await expect(page.getByTestId("person-page").or(page.getByTestId("organisation-page"))).toBeVisible();
    await moveTo(page, `/stakeholders`);
    await rows(page).filter({ has: page.locator('a[href^="/stakeholders/people/"]') }).first().getByRole("link").click();
    await expect(page.getByTestId("person-page").getByTestId("record-fact").first()).toBeVisible();
    await shot(page, `person-page-light-${size}`, true);
  });

  test(`light at ${size}: loading, empty, no match and error`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await signIn(page, "light");

    await holdList(page, () => new Promise<void>(() => {}));
    await moveTo(page, "/stakeholders");
    await expect(list(page).getByTestId("skeleton")).toBeVisible();
    await shot(page, `state-loading-light-${size}`);

    await page.unrouteAll({ behavior: "ignoreErrors" });
    await holdList(page, (route) => route.fulfill({ json: { cards: [], pageSize: 25 } }));
    await moveTo(page, "/");
    await moveTo(page, "/stakeholders");
    await expect(list(page).getByTestId("empty-state")).toHaveText("No stakeholders yet");
    await expect(list(page).getByRole("button", { name: "New person" })).toHaveCount(2);
    await shot(page, `state-empty-light-${size}`);

    await page.unrouteAll({ behavior: "ignoreErrors" });
    await holdList(page, (route) => route.fulfill({ status: 503, json: {} }));
    await moveTo(page, "/");
    await moveTo(page, "/stakeholders");
    await expect(list(page).getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(list(page).getByRole("button", { name: "New person" })).toBeVisible();
    await expect(list(page).getByTestId("list-filters")).toBeVisible();
    await shot(page, `state-error-light-${size}`);

    await page.unrouteAll({ behavior: "ignoreErrors" });
    await moveTo(page, "/");
    await openList(page);
    await list(page).getByRole("searchbox").fill("zzzz no such name");
    await list(page).getByRole("button", { name: "Search", exact: true }).click();
    await expect(list(page).getByTestId("empty-state")).toHaveText("No stakeholders match these filters");
    await shot(page, `state-no-match-light-${size}`);
  });

  for (const theme of ["dark", "contrast"] as const) {
    test(`${theme} at ${size}: the list and the panel`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await signIn(page, theme);
      await openList(page);
      await shot(page, `list-table-${theme}-${size}`);
      await openPanel(page);
      await shot(page, `panel-${theme}-${size}`);
    });
  }
}

test("light at 1440: the organisation page, and the person page scrolled to its foot", async ({ page }) => {
  await page.setViewportSize(WIDE);
  await signIn(page, "light");
  await moveTo(page, "/stakeholders");
  await rows(page).filter({ has: page.locator('a[href^="/stakeholders/organisations/"]') }).first().getByRole("link").click();
  await expect(page.getByTestId("organisation-page").getByTestId("key-facts")).toBeVisible();
  await shot(page, "organisation-page-light-1440", true);

  // One screen, not the whole page: it shows that the sidebar still fills the left edge at the foot of a long page.
  await moveTo(page, "/stakeholders");
  await rows(page).filter({ has: page.locator('a[href^="/stakeholders/people/"]') }).first().getByRole("link").click();
  await expect(page.getByTestId("person-page").getByTestId("key-facts")).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.getByTestId("shell-footer")).toBeInViewport();
  await shot(page, "person-page-scrolled-1440");
});

test("sanity at 1024: the list, and the panel over it", async ({ page }) => {
  await page.setViewportSize(SANITY);
  await signIn(page, "light");
  await openList(page);
  await shot(page, "list-table-light-1024");
  await openPanel(page);
  await shot(page, "panel-light-1024");
});

test("every picture was written", () => {
  expect(readdirSync(folder).filter((name) => name.endsWith(".png"))).toHaveLength(IMAGE_COUNT);
});
