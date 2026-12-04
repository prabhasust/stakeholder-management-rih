// T025 (TS-28; FR-038, NFR-UX-01, NFR-UX-02, NFR-UX-04, NFR-UX-05, NFR-UX-06): the list, record page and form building
// blocks on the proving pages meet WCAG 2.1 AA in each state: axe (wcag2a, wcag2aa, wcag21a, wcag21aa) finds nothing in
// loading, empty, error and AI-unavailable states; a keyboard-only walk pages, sorts, filters, searches, opens a record
// and saves a form with visible focus; after a page change focus is on the list heading and "Showing 26 to 50" is
// announced; each field error is linked to its field; nothing is lost at 200% zoom or 320 CSS pixels.
//
// Browsers: the run's browser (Chrome where installed, playwright.config.ts). Edge is the same suite with
// SRIH_BROWSER_CHANNEL=msedge, run by a person where Edge is installed (implementation-notes.md, For a person).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { pageIds, userWithMostRecords } from "../helpers/framework-key";
import { moveTo, openProvingList, setRecordsFault, signInAsSeeded, waitForList, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The proving pages exist in the simulated build only.");

const reader = () => userWithMostRecords("issue");
const firstIssue = () => pageIds(reader(), 1)[0];

async function expectNoViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const findings = results.violations.flatMap((violation) =>
    violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}: ${node.failureSummary ?? violation.help}`),
  );
  expect(findings, label).toEqual([]);
}

/** Holds every read-door reply until the returned function is called, so the loading state can be checked. */
async function holdRecordReplies(page: Page): Promise<() => void> {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/v1/records/**", async (route) => {
    await released;
    await route.continue();
  });
  return release;
}

/** The record page of the first issue, waiting until its header shows. */
async function openRecordPage(page: Page): Promise<void> {
  await moveTo(page, `/framework/records/issue/${firstIssue()}`);
  await expect(page.getByTestId("record-header")).toBeVisible();
}

/** Opens the proving form for the first issue from its record page. */
async function openForm(page: Page): Promise<void> {
  await openRecordPage(page);
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(page.getByTestId("record-form")).toBeVisible();
}

/** The focused element has a visible focus indicator (an outline or a box shadow). */
async function expectVisibleFocus(page: Page, label: string): Promise<void> {
  const style = await page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element || element === document.body) return { outline: "none", width: "0px", shadow: "none" };
    const computed = getComputedStyle(element);
    return { outline: computed.outlineStyle, width: computed.outlineWidth, shadow: computed.boxShadow };
  });
  expect(style.outline !== "none" && style.width !== "0px" || style.shadow !== "none", `${label}: ${JSON.stringify(style)}`).toBe(true);
}

/** Presses Tab until the focused element matches, at most `limit` times. */
async function tabTo(page: Page, matches: (page: Page) => Promise<boolean>, limit = 80): Promise<void> {
  for (let press = 0; press < limit; press += 1) {
    await page.keyboard.press("Tab");
    if (await matches(page)) return;
  }
  throw new Error("The element was not reached with Tab.");
}

/** How far the page itself scrolls sideways, in CSS pixels (0 or less: not at all). */
const sidewaysOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const focusedName = (page: Page) => page.evaluate(() => {
  const element = document.activeElement as HTMLElement | null;
  return `${element?.tagName ?? ""}:${element?.getAttribute("aria-label") ?? element?.textContent?.trim() ?? ""}`;
});

test.describe("TS-28 axe in each state", () => {
  test.afterEach(async ({ request }) => { await setRecordsFault(request, "none"); });

  test("the list: loading, filled, empty and error", async ({ page, request }) => {
    await signInAsSeeded(page, reader().user);
    const release = await holdRecordReplies(page);
    await moveTo(page, "/framework/records/issue");
    await expect(page.getByTestId("record-list").locator("[aria-busy='true']")).toBeVisible();
    await expectNoViolations(page, "list loading");
    release();
    await waitForList(page);
    await expectNoViolations(page, "list filled");
    await page.getByRole("searchbox").fill("zzqx no such issue");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByTestId("empty-state")).toBeVisible();
    await expectNoViolations(page, "list empty");
    await setRecordsFault(request, "bad_data");
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expectNoViolations(page, "list error");
  });

  test("the record page: loading, filled with AI unavailable, and not found", async ({ page }) => {
    await signInAsSeeded(page, reader().user);
    const release = await holdRecordReplies(page);
    await moveTo(page, `/framework/records/issue/${firstIssue()}`);
    await expect(page.locator("[aria-busy='true']")).toBeVisible();
    await expectNoViolations(page, "record loading");
    release();
    await expect(page.getByTestId("record-header")).toBeVisible();
    await expect(page.getByText("AI is not available right now. The rest of this page still works.")).toBeVisible();
    await expectNoViolations(page, "record filled, AI unavailable");
    await moveTo(page, `/framework/records/issue/${crypto.randomUUID()}`);
    await expect(page.getByTestId("record-not-found")).toBeVisible();
    await expectNoViolations(page, "record not found");
  });

  test("the form: filled, field error and save failure", async ({ page, request }) => {
    await signInAsSeeded(page, reader().user);
    await openForm(page);
    await expectNoViolations(page, "form filled");
    const title = page.getByLabel(/^Title/);
    await title.fill("");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    // The field error is linked to its field.
    const described = await title.getAttribute("aria-describedby");
    expect(described).toBeTruthy();
    await expect(page.locator(`[id='${described!.split(" ")[0]}']`)).toBeVisible();
    await expectNoViolations(page, "form field error");
    await title.fill("A changed title for the accessibility check");
    await setRecordsFault(request, "down");
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible({ timeout: 45_000 });
    await expectNoViolations(page, "form save failure");
  });
});

test.describe("TS-28 keyboard only", () => {
  test("pages, sorts, filters, searches and opens a record with visible focus; the page change is announced", async ({ page }) => {
    await signInAsSeeded(page, reader().user);
    await openProvingList(page, "issue");
    await page.getByTestId("list-heading").focus();

    // Page: Next by keyboard, then focus is on the list heading and the position is announced.
    await tabTo(page, async (current) => (await focusedName(current)) === "BUTTON:Next");
    await expectVisibleFocus(page, "Next");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("list-showing")).toHaveText("Showing 26 to 50");
    await expect(page.getByTestId("list-heading")).toBeFocused();
    await expect(page.getByTestId("list-announcement")).toHaveText("Showing 26 to 50");

    // Sort: the Status column header by keyboard.
    await tabTo(page, async (current) => (await focusedName(current)).startsWith("BUTTON:Status"));
    await expectVisibleFocus(page, "sort by Status");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("columnheader", { name: /Status/ })).toHaveAttribute("aria-sort", "ascending");

    // Filter: the status choice by keyboard.
    await page.getByLabel("Filter by status").focus();
    await expectVisibleFocus(page, "filter");
    // Typing the option's first letter chooses it on a closed choice (ArrowDown opens the menu on macOS instead).
    await page.keyboard.press("o");
    await waitForList(page);
    await expect(page.getByTestId("active-filters")).toBeVisible();

    // Search: type and press Enter.
    await page.getByRole("searchbox").focus();
    await expectVisibleFocus(page, "search box");
    await page.keyboard.type("bulk issue 10");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("search-words")).toBeVisible();
    await waitForList(page);

    // Open a record: Tab to the first record link and press Enter.
    await page.getByRole("button", { name: "Clear search" }).focus();
    await tabTo(page, async (current) => current.evaluate(() => document.activeElement?.closest("[data-record-id]") !== null));
    await expectVisibleFocus(page, "record link");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/framework\/records\/issue\/[0-9a-f-]+$/);
    await expect(page.getByTestId("record-header")).toBeVisible();
  });

  test("saves a form by keyboard with visible focus", async ({ page }) => {
    await signInAsSeeded(page, reader().user);
    await openRecordPage(page);
    await page.getByRole("button", { name: "Edit", exact: true }).focus();
    await expectVisibleFocus(page, "Edit");
    await page.keyboard.press("Enter");
    const title = page.getByLabel(/^Title/);
    await title.focus();
    await expectVisibleFocus(page, "Title field");
    await page.keyboard.press("End");
    await page.keyboard.type(" (keyboard)");
    await tabTo(page, async (current) => (await focusedName(current)) === "BUTTON:Save");
    await expectVisibleFocus(page, "Save");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("save-status")).toHaveText("Saved");
  });
});

test.describe("TS-28 200% zoom and 320 CSS pixels", () => {
  for (const [label, width] of [["200% zoom of 1280", 640], ["320 CSS pixels", 320]] as const) {
    test(`nothing of the list is lost at ${label}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await signInAsSeeded(page, reader().user);
      await openProvingList(page, "issue");
      for (const control of [page.getByRole("searchbox"), page.getByLabel("Filter by status"), page.getByRole("button", { name: "Next", exact: true })]) {
        await control.scrollIntoViewIfNeeded();
        await expect(control).toBeVisible();
      }
      // The page itself never scrolls sideways; a wide table scrolls inside its own region.
      expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
    });

    test(`nothing of the record page is lost at ${label}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await signInAsSeeded(page, reader().user);
      await openRecordPage(page);
      await expect(page.getByTestId("record-name")).toBeVisible();
      expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
    });
  }
});
