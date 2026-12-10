// F-021 T080 (TS-34; NFR-002, NFR-UX-01, NFR-UX-03, NFR-UX-05, NFR-UX-06, FR-030): every commitment screen and dialog passes the
// automated accessibility checks (WCAG 2.1 AA) at 1440 × 900, 1024 × 768 and 390 × 844; a keyboard walk reaches every action with a
// visible focus, including every board move and the close dialog; the coloured screens keep their contrast in the light, dark and
// contrast sets; and the form is one column under 768 px. Written after the screens, so not seen to fail first; see the notes.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { moveTo, resetRecords } from "./framework-support";
import { laidCommitment, openAs } from "./commitment-support";
import { COMMITMENT_DIALOGS, COMMITMENT_SCREENS } from "./commitment-screen-list";

const WIDTHS = [[1440, 900], [1024, 768], [390, 844]] as const;

test.afterEach(async ({ request }) => { await resetRecords(request); });

async function expectNoViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const findings = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}`));
  expect(findings, label).toEqual([]);
}

/** No part of the page is wider than the window. */
async function expectNoSidewaysScroll(page: Page, label: string): Promise<void> {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), label).toBeLessThanOrEqual(0);
}

for (const [width, height] of WIDTHS) {
  test.describe(`at ${width} px`, () => {
    test.use({ viewport: { width, height } });

    for (const screen of COMMITMENT_SCREENS) {
      test(`nfr_ux_01 ${screen.id} has no accessibility violations`, async ({ page }) => {
        await openAs(page, "lead", screen.path());
        await expect(screen.ready(page)).toBeVisible();
        await expectNoViolations(page, screen.id);
        await expectNoSidewaysScroll(page, screen.id);
      });
    }

    for (const dialog of COMMITMENT_DIALOGS) {
      test(`nfr_ux_01 the ${dialog.id} has no accessibility violations and gives focus back`, async ({ page }) => {
        await openAs(page, "lead", `/my-commitments/${laidCommitment("COM-DUE-P8").id}`);
        await expect(page.getByTestId("commitment-page")).toBeVisible();
        await dialog.open(page);
        const shown = page.getByTestId(dialog.testId);
        await expect(shown).toBeVisible();
        await expectNoViolations(page, dialog.id);
        await page.keyboard.press("Escape");
        await expect(shown).toHaveCount(0);
        await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe("BUTTON");
      });
    }
  });
}

/** Puts a value set on the page, with the app's own function: a browser frame shows light only (F-010 FR-028). */
async function wearValueSet(page: Page, set: "light" | "dark" | "contrast"): Promise<void> {
  const values: Record<string, string> = {};
  const collector = { style: { setProperty: (name: string, value: string) => { values[name] = value; } } };
  applyTokens(set, {}, collector as unknown as HTMLElement);
  await page.evaluate((properties) => {
    for (const [name, value] of Object.entries(properties)) document.documentElement.style.setProperty(name, value);
  }, values);
}

test.describe("the value sets", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  const COLOURED = COMMITMENT_SCREENS.filter((screen) => ["S-1 list", "S-2 board", "S-3 page", "S-9 home"].includes(screen.id));

  for (const set of ["light", "dark", "contrast"] as const) {
    for (const screen of COLOURED) {
      test(`nfr_ux_03 the ${screen.id} keeps its contrast in ${set}`, async ({ page }) => {
        await openAs(page, "lead", screen.path());
        await expect(screen.ready(page)).toBeVisible();
        await wearValueSet(page, set);
        await expectNoViolations(page, `${screen.id} in ${set}`);
      });
    }
  }
});

test.describe("the keyboard", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  /** Presses Tab up to `most` times and returns the name of each control reached, with whether its focus can be seen. */
  async function walk(page: Page, most: number): Promise<Array<{ name: string; visible: boolean }>> {
    const reached: Array<{ name: string; visible: boolean }> = [];
    for (let press = 0; press < most; press += 1) {
      await page.keyboard.press("Tab");
      reached.push(await page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        if (element === null || element === document.body) return { name: "", visible: false };
        const style = getComputedStyle(element);
        const outline = style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0;
        const shadow = style.boxShadow !== "none";
        const name = element.getAttribute("aria-label") ?? (element.textContent ?? "").replace(/\s+/g, " ").trim();
        return { name, visible: outline || shadow };
      }));
    }
    return reached;
  }

  test("nfr_ux_05 the commitment page's actions are all reached by Tab, each with a visible focus", async ({ page }) => {
    await openAs(page, "lead", `/my-commitments/${laidCommitment("COM-DUE-P8").id}`);
    await expect(page.getByTestId("commitment-page")).toBeVisible();
    const reached = await walk(page, 80);
    const names = reached.map((one) => one.name);
    for (const action of ["Mark as done", "More actions", "Change owner", "Consulted and informed", "Link a person"]) {
      expect(names.some((name) => name.includes(action)), `Tab reaches ${action}`).toBe(true);
    }
    expect(reached.filter((one) => one.name !== "" && !one.visible).map((one) => one.name)).toEqual([]);
  });

  test("nfr_ux_05 every board card can be moved by the keyboard, and the close dialog is used by it", async ({ page }) => {
    await openAs(page, "lead", "/my-commitments?view=board");
    await expect(page.getByTestId("board-card").first()).toBeVisible();
    const moves = page.getByRole("button", { name: /Move to…/ });
    expect(await moves.count()).toBeGreaterThan(0);
    // Every card the lead sees has its own move control, so no move is for the mouse alone.
    expect(await moves.count()).toBe(await page.getByTestId("board-card").count());
    const first = moves.first();
    await first.focus();
    await expect(first).toBeFocused();
    await page.keyboard.press("Enter");
    const choice = page.getByRole("menuitem").first();
    await expect(choice).toBeVisible();
    await page.keyboard.press("Escape");
    // The close dialog from the keyboard: the page's "Mark as done" opened with Enter, and Escape gives the focus back.
    await moveTo(page, `/my-commitments/${laidCommitment("COM-DUE-P8").id}`);
    const done =page.getByRole("button", { name: "Mark as done" });
    await done.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByTestId("commitment-close-dialog");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(done).toBeFocused();
  });
});

test.describe("the form on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("nfr_ux_06 the fields are one under another", async ({ page }) => {
    await openAs(page, "lead", "/my-commitments/new");
    const form = page.getByTestId("commitment-form");
    await expect(form.getByLabel(/^Title/)).toBeVisible();
    const lefts: number[] = [];
    const tops: number[] = [];
    for (const label of [/^Title/, /^Made by/, /^Due date/, /^Team/]) {
      const box = (await form.getByLabel(label).boundingBox())!;
      lefts.push(Math.round(box.x));
      tops.push(box.y);
    }
    expect(new Set(lefts).size).toBe(1);
    expect([...tops].sort((first, second) => first - second)).toEqual(tops);
  });
});
