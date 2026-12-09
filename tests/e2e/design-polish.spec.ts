// F-050 pr gate feedback #1 (FR-046, NFR-UX-01, FR-009, FR-017, FR-021, FR-022 to FR-028, FR-053): the visible defects the
// first after-screenshots showed and no test caught. One test per defect, each on the real screens.
// 1. No sideways scroll at 1280, 768 and 320 CSS pixels on every themed screen.
// 2. A record page shows its sensitivity once, in the trust strip.
// 3. The heading that takes focus on a page change shows no ring (programmatic focus); a keyboard-focused control does.
// 4. Navigation items are full-width rows, with no underline, and the current one is marked by the bar and bold.
// 5. The register table sits on the card surface, with row dividers; short values and chips stay on one line at 1280.
// 6. A record page's "Person" page heading is the small label above the title row (F-010 FR-003 and FR-020 keep it as the h1).
import { expect, test, type Locator } from "@playwright/test";
import { DESIGN_SCREENS, reshowScreen, showScreen } from "./design-screens";
import { moveTo, readerOf, resetRecords, signInAsSeeded } from "./framework-support";
import { backToFirstPage, findStakeholder } from "./register-support";

const screenById = (id: string) => DESIGN_SCREENS.find((screen) => screen.id === id)!;

// Two seeded organisations with the widest marks (records seed): "Current" with "Ministerial – restricted", and
// "Current", "Sensitive" and "Unverified" together.
const LONG_PAIR_ROW = "5eed0001-0000-4000-8000-000000003007";
const THREE_MARK_ROW = "5eed0001-0000-4000-8000-000000003025";

/** How many lines the chips of one row's marks take. */
const markLines = (marks: Locator) =>
  marks.evaluate((element) => new Set([...element.children].map((child) => Math.round(child.getBoundingClientRect().top))).size);

/** How far the table is wider than its card: more than 0 means a column is out of view. */
const hiddenWidth = (table: Locator) => table.evaluate((element) => element.parentElement!.scrollWidth - element.parentElement!.clientWidth);

test.describe("1. no sideways scroll on any themed screen", () => {
  for (const screen of DESIGN_SCREENS) {
    test(`${screen.id} at 1280, 768 and 320 CSS pixels`, async ({ page }) => {
      let shown = false;
      for (const width of [1280, 768, 320]) {
        await page.setViewportSize({ width, height: 900 });
        if (!shown || screen.user === null) await showScreen(page, screen, "light");
        else await reshowScreen(page, screen, "light");
        shown = true;
        // The filter choices load after the cards; the overflow was in the filter bar, so wait for it.
        if (screen.id === "register-stakeholder-list") await expect(page.getByTestId("list-filters")).toBeVisible();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${screen.id} at ${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }
});

test.describe("2 to 6. record and list polish at 1280 px", () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  // One test for each record page: each signs in as its own user, so each needs a fresh page.
  for (const id of ["register-person-page", "register-organisation-page"]) {
    test(`2. ${id} shows exactly one sensitivity element`, async ({ page }) => {
      await showScreen(page, screenById(id), "light");
      const count = await page.locator('[data-trust-part="sensitivity"], [data-testid="badge-sensitivity"], [data-testid="record-sensitivity"]').count();
      expect(count).toBe(1);
    });
  }

  test("3. the heading that takes focus on a page change shows no ring, and a keyboard-focused link still does", async ({ page }) => {
    await showScreen(page, screenById("shell-home"), "light");
    // Choose the link with the keyboard, the case where a browser treats the next script focus as keyboard focus too.
    await page.getByTestId("nav-item-stakeholders").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("page-title")).toBeFocused();
    expect(await page.getByTestId("page-title").evaluate((heading) => getComputedStyle(heading).outlineStyle)).toBe("none");
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle);
    expect(ring).toBe("solid");
  });

  test("4. navigation items are full-width rows without underline; the current one has the bar and medium weight", async ({ page }) => {
    await showScreen(page, screenById("register-stakeholder-list"), "light");
    const current = page.locator('[data-testid="shell-navigation"] a[aria-current="page"]');
    await expect(current).toHaveCount(1);
    const other = page.locator('[data-testid="shell-navigation"] a:not([aria-current])').first();
    for (const link of [current, other]) {
      const style = await link.evaluate((element) => {
        const computed = getComputedStyle(element);
        return { decoration: computed.textDecorationLine, width: element.getBoundingClientRect().width, parent: element.parentElement!.getBoundingClientRect().width };
      });
      expect(style.decoration).toBe("none");
      expect(Math.round(style.width)).toBe(Math.round(style.parent));
    }
    expect(await current.evaluate((element) => getComputedStyle(element).fontWeight)).toBe("500");
    await expect(current.getByTestId("nav-current-mark")).toBeVisible();
    // Hover changes the row's background, from a component token.
    const before = await other.evaluate((element) => getComputedStyle(element).backgroundColor);
    await other.hover();
    expect(await other.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe(before);
  });

  test("5. the register table is on the card surface, with row dividers, and its short values do not wrap", async ({ page }) => {
    await showScreen(page, screenById("register-stakeholder-list"), "light");
    const table = page.getByTestId("list-table");
    if (!(await table.isVisible())) await page.getByRole("button", { name: "Table", exact: true }).click();
    await expect(table).toBeVisible();
    const wrapBackground = await table.evaluate((element) => getComputedStyle(element.parentElement!).backgroundColor);
    expect(wrapBackground).not.toBe("rgba(0, 0, 0, 0)");
    expect(await table.locator("tbody td").first().evaluate((cell) => getComputedStyle(cell).borderBottomWidth)).toBe("1px");
    for (const cell of await table.locator('[data-testid="stakeholder-last-contact"], [data-testid="stakeholder-primary-owner"]').all()) {
      const lines = await cell.evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return new Set([...range.getClientRects()].map((box) => Math.round(box.top))).size;
      });
      expect(lines, "a short value stays on one line").toBeLessThanOrEqual(1);
    }
    for (const marks of await table.locator(".register-marks").all()) {
      expect(await markLines(marks), "status chips share one line").toBeLessThanOrEqual(1);
    }
    // One line must not be bought by pushing the last column out of view (F-051: every column fits at 1280).
    expect(await hiddenWidth(table)).toBeLessThanOrEqual(0);
  });

  // The first page of the user above holds only short marks, so the rule is measured again on the widest rows (F-051).
  test("5. the widest marks: a long pair shares one line; three marks wrap only below 1440 px", async ({ page, request }) => {
    await resetRecords(request);
    const reader = readerOf(LONG_PAIR_ROW, (user) => readerOf(THREE_MARK_ROW, (other) => other.hubUserId === user.hubUserId) !== undefined);
    expect(reader, "one seeded user may open both rows").toBeDefined();
    await signInAsSeeded(page, reader!);
    await moveTo(page, "/stakeholders");
    await page.getByTestId("view-toggle").getByRole("button", { name: "Table", exact: true }).click();
    const table = page.getByTestId("list-table");

    const pair = (await findStakeholder(page, LONG_PAIR_ROW)).locator(".register-marks");
    await expect(pair).toContainText("Current");
    await expect(pair).toContainText("Ministerial – restricted");
    expect(await markLines(pair), "the long pair shares one line").toBe(1);
    expect(await hiddenWidth(table)).toBeLessThanOrEqual(0);

    await backToFirstPage(page);
    const three = (await findStakeholder(page, THREE_MARK_ROW)).locator(".register-marks");
    for (const word of ["Current", "Sensitive", "Unverified"]) await expect(three).toContainText(word);
    // The recorded default: no room for a third chip on a laptop, so it wraps rather than hide a column.
    expect(await markLines(three), "three marks wrap at 1280").toBeGreaterThan(1);
    expect(await hiddenWidth(table)).toBeLessThanOrEqual(0);
    await page.setViewportSize({ width: 1440, height: 900 });
    expect(await markLines(three), "three marks share one line at 1440").toBe(1);
    expect(await hiddenWidth(table)).toBeLessThanOrEqual(0);
  });

  test("6. on a record page the page heading is the small label above the title row", async ({ page }) => {
    await showScreen(page, screenById("register-person-page"), "light");
    const label = await page.getByTestId("page-title").evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    const name = await page.getByTestId("record-name").evaluate((element) => parseFloat(getComputedStyle(element).fontSize));
    expect(label).toBeLessThan(name);
    await expect(page.locator("h1")).toHaveCount(1);
  });
});
