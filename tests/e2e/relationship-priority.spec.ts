// F-025 T064 (TS-24 map, TS-22; FR-011, FR-012, FR-020, NFR-002, NFR-UX-04, NFR-UX-05; Story 3 sc. 5, 6): the priority list and the
// priority map in the started web app, signed in as a holder of the column profile.
// - The list shows position, name with type, organisation, status with icon and word, primary owner and date, in the key's order,
//   and no score: the words "scope" and "rating" are on no screen.
// - Every map point is a button reachable by arrow keys with visible focus; Enter opens the stakeholder, or the shared point's list.
// - "Show as a table" holds the same people and sorts by each column. Dates read "27 Nov 2026".
// - M-09 (no one listed), M-10 (the read was cut) and M-12 (a setting is missing) show in their states.
// Expected values come from the relationship answer key; the three states are made by changing the backend's reply in the browser,
// so the screen is checked on what it does with each answer (the backend's own answers are tested at its doors).
import { expect, test, type Page } from "@playwright/test";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";
import { moveTo } from "./framework-support";
import { entriesOf, expectedOf, openAs } from "./relationship-support";

test.use({ viewport: { width: 1280, height: 900 } });

const PAGE_SIZE = 50;
const DATE = /^\d{1,2} [A-Z][a-z]{2,8} \d{4}$/;

/** The holder and the key's default-configuration order for the whole list. */
function wholeList(): { user: string; ids: string[] } {
  const entry = entriesOf("ASM-VOLUME").find((candidate) => expectedOf(candidate).assessmentAccess && (expectedOf(candidate).priorityOrder?.length ?? 0) > 0)!;
  const order = expectedOf(entry).priorityOrder!.find((candidate) => candidate.configurationId === "default" && Object.keys(candidate.filter).length === 0)!;
  return { user: entry.seededUser, ids: order.stakeholderIds };
}

/** The key's points of the whole map for one holder (the ASM-VOLUME case), with the default configuration. */
function wholeMap(user: string) {
  const entry = entriesOf("ASM-VOLUME").find((candidate) => candidate.seededUser === user && (expectedOf(candidate).mapPoints?.length ?? 0) > 0)!;
  return expectedOf(entry).mapPoints!;
}

/** The stakeholder ids of the rows on screen, from each row's name link, in order. */
const rowIds = (page: Page, rowTestId: string) =>
  page.getByTestId(rowTestId).locator("th a").evaluateAll((links) => links.map((link) => (link.getAttribute("href") ?? "").split("/").pop() ?? ""));

/** Changes one read of the backend before the page sees it: the real reply, with `change` applied to its body. */
async function changeReply(page: Page, urlPart: string, change: (body: Record<string, unknown>) => void): Promise<void> {
  await page.route(`**/api/v1/relationships/${urlPart}*`, async (route) => {
    const real = await route.fetch();
    const body = await real.json() as Record<string, unknown>;
    change(body);
    await route.fulfill({ response: real, json: body });
  });
}

test("fr_011 the list is the key's order, with status as icon and word, and says the date as 27 Nov 2026", async ({ page }) => {
  const { user, ids } = wholeList();
  await openAs(page, user, "/priority-map");
  await expect(page.getByTestId("priority-list")).toBeVisible();
  await expect(page.getByRole("heading", { name: `Priority list (${ids.length})` })).toBeVisible();
  expect(await rowIds(page, "priority-row")).toEqual(ids.slice(0, PAGE_SIZE));
  const first = page.getByTestId("priority-row").first();
  await expect(first.getByTestId("relationship-status-chip").locator("svg")).toHaveCount(1);
  await expect(first.getByTestId("relationship-status-chip")).toHaveText(/^(Strong|Steady|Cooling|At risk|Not assessed)$/);
  await expect(first.locator("td").nth(0)).toHaveText("1");
  await expect(first.locator("td").last()).toHaveText(DATE);
  await expect(page.getByRole("columnheader")).toHaveText(["Position", "Name", "Organisation", "Relationship status", "Primary owner", "Latest assessment"]);
  // "Show more" asks for the next page and keeps the first one in place.
  await page.getByRole("button", { name: "Show more" }).click();
  await expect(page.getByTestId("priority-row")).toHaveCount(Math.min(ids.length, PAGE_SIZE * 2));
  expect(await rowIds(page, "priority-row")).toEqual(ids.slice(0, PAGE_SIZE * 2));
});

test("fr_011 no screen shows a score or the words scope and rating", async ({ page }) => {
  const { user } = wholeList();
  await openAs(page, user, "/priority-map");
  for (const screen of ["/priority-map", "/priority-map?view=map"]) {
    await moveTo(page, screen);
    await expect(page.getByRole("main")).toContainText(/Priority (list|map) \(\d+\)/);
    const text = await page.getByRole("main").innerText();
    expect(text, screen).not.toMatch(/\b(scope|rating|score)\b/i);
  }
});

test("fr_012 the map has one button for each point of the key, and each has a name with power, interest and urgency", async ({ page }) => {
  const { user } = wholeList();
  const expected = wholeMap(user);
  await openAs(page, user, "/priority-map?view=map");
  const points = page.getByTestId("priority-map-point");
  await expect(points.first()).toBeVisible();
  await expect(points).toHaveCount(expected.length);
  const single = expected.find((point) => point.count === 1);
  if (single !== undefined) await expect(page.getByRole("button", { name: new RegExp(`power ${single.power}, interest ${single.interest}, urgency ${single.urgencyStep}, Relationship status`) })).toHaveCount(1);
  const shared = expected.find((point) => point.count > 1);
  if (shared !== undefined) await expect(page.getByRole("button", { name: `${shared.count} stakeholders at power ${shared.power}, interest ${shared.interest}` })).toBeVisible();
  for (const step of [1, 2, 3, 4, 5]) await expect(page.getByTestId("priority-map-legend")).toContainText(`Urgency ${step}`);
  await expect(page.getByTestId("priority-map-axis")).toContainText("Interest: 1 (low)");
});

test("nfr_ux_04 arrow keys move between map points in priority order with a visible focus, and Enter opens the stakeholder", async ({ page }) => {
  const { user } = wholeList();
  await openAs(page, user, "/priority-map?view=map");
  const points = page.getByTestId("priority-map-point");
  await expect(points.first()).toBeVisible();
  await points.first().focus();
  await expect(points.first()).toBeFocused();
  const outline = await points.first().evaluate((element) => getComputedStyle(element).outlineStyle + " " + getComputedStyle(element).outlineWidth + " " + getComputedStyle(element).boxShadow);
  expect(outline, "focus is drawn").not.toMatch(/^none 0px none$/);
  await page.keyboard.press("ArrowRight");
  await expect(points.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(points.first()).toBeFocused();
  // Enter on a single point goes to that stakeholder's page; on a shared point it opens the panel listing its members.
  const names = await points.evaluateAll((buttons) => buttons.map((button) => button.getAttribute("aria-label") ?? ""));
  const sharedAt = names.findIndex((name) => /^\d+ stakeholders at/.test(name));
  if (sharedAt >= 0) {
    await points.nth(sharedAt).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("priority-map-panel").locator("a").first()).toBeVisible();
    // The panel is a dialog over the map, so the map waits behind it until Escape closes it and focus returns.
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("priority-map-panel")).toHaveCount(0);
    await expect(points.nth(sharedAt)).toBeFocused();
  }
  const singleAt = names.findIndex((name) => !/^\d+ stakeholders at/.test(name));
  if (singleAt >= 0) {
    await points.nth(singleAt).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/stakeholders\/(people|organisations)\//);
  }
});

test("fr_012 the table twin holds the same people as the map and sorts by each column", async ({ page }) => {
  const { user } = wholeList();
  await openAs(page, user, "/priority-map?view=map");
  await expect(page.getByTestId("priority-map-point").first()).toBeVisible();
  // The table lists the people at the points: as many rows as the points' counts add up to.
  const people = wholeMap(user).reduce((sum, point) => sum + point.count, 0);
  await page.getByRole("button", { name: "Show as a table" }).click();
  const table = page.getByTestId("priority-map-table");
  await expect(table).toBeVisible();
  await expect(page.getByTestId("priority-map-table-row")).toHaveCount(people);
  for (const column of ["Name", "Power", "Interest", "Urgency", "Relationship status"]) {
    const header = table.getByRole("columnheader", { name: new RegExp(column) });
    await header.getByRole("button").click();
    await expect(header, column).toHaveAttribute("aria-sort", /ascending|descending/);
  }
  await page.getByRole("button", { name: "Show as a map" }).click();
  await expect(page.getByTestId("priority-map")).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 375, height: 800 } });
  test("nfr_ux_05 the table is shown first under 768 px", async ({ page }) => {
    const { user } = wholeList();
    await openAs(page, user, "/priority-map?view=map");
    await expect(page.getByTestId("priority-map-table")).toBeVisible();
    await expect(page.getByTestId("priority-map")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Show as a map" })).toBeVisible();
  });
});

test.describe("states the backend can answer", () => {
  test("fr_011 M-09 when no one is listed, M-10 when the read was cut, M-12 when a setting is missing", async ({ page }) => {
    const { user } = wholeList();
    await changeReply(page, "priority", (body) => { body.rows = []; body.total = 0; delete body.nextCursor; });
    await openAs(page, user, "/priority-map");
    await expect(page.getByText(RELATIONSHIP_WORDS.M09)).toBeVisible();
    await page.unroute("**/api/v1/relationships/priority*");

    await changeReply(page, "priority", (body) => { body.complete = false; });
    await moveTo(page, "/priority-map?x=1");
    await page.reload();
    await expect(page.getByText(RELATIONSHIP_WORDS.M10)).toBeVisible();
    await page.unroute("**/api/v1/relationships/priority*");

    await changeReply(page, "priority", (body) => { body.settingsReady = false; body.rows = []; });
    await page.reload();
    await expect(page.getByTestId("relationship-settings-missing")).toContainText(RELATIONSHIP_WORDS.M12);
  });
});
