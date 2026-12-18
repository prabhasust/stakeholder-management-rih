// F-023 T072, T080 (TS-27; NFR-002, NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-06, FR-030): every risk screen and dialog
// passes the automated accessibility checks at a desktop, a tablet and a phone width; the matrix keeps its contrast in
// the light, dark and contrast sets; and the form is one column on a phone.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { RISK_DIALOGS, RISK_SCREENS } from "./risk-screen-list";
import { openAs, packRisk } from "./risk-support";

const WIDTHS = [[1280, 900], [1024, 900], [375, 800]] as const;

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

    for (const screen of RISK_SCREENS) {
      test(`nfr_ux_01 ${screen.id} has no accessibility violations`, async ({ page }) => {
        await openAs(page, "lead", screen.path());
        await expect(page.getByTestId(screen.testId).first()).toBeVisible();
        await expectNoViolations(page, screen.id);
        await expectNoSidewaysScroll(page, screen.id);
      });
    }

    for (const dialog of RISK_DIALOGS) {
      test(`nfr_ux_01 the ${dialog.id} has no accessibility violations and gives focus back`, async ({ page }) => {
        await openAs(page, "lead", `/risks/${packRisk(dialog.caseId).id}`);
        await expect(page.getByTestId("risk-page")).toBeVisible();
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
  test.use({ viewport: { width: 1280, height: 900 } });

  // Home's card, the matrix, the table and an escalated risk's page: one sign-in each.
  const COLOURED = RISK_SCREENS.filter((screen) => ["home-open-risks", "register-matrix", "register-table", "risk-page"].includes(screen.id));

  for (const set of ["light", "dark", "contrast"] as const) {
    for (const screen of COLOURED) {
      test(`nfr_ux_03 the ${screen.id} keeps its contrast in ${set}`, async ({ page }) => {
        await openAs(page, "lead", screen.path());
        await expect(page.getByTestId(screen.testId).first()).toBeVisible();
        await wearValueSet(page, set);
        await expectNoViolations(page, `${screen.id} in ${set}`);
      });
    }
  }
});

test.describe("the form on a phone", () => {
  test.use({ viewport: { width: 375, height: 800 } });

  test("nfr_ux_06 the fields are one under another", async ({ page }) => {
    await openAs(page, "lead", "/risks/new");
    const form = page.getByTestId("risk-form");
    await expect(form.getByLabel(/^Title/)).toBeVisible();
    const lefts: number[] = [];
    const tops: number[] = [];
    for (const label of [/^Title/, /^Category/, /^Likelihood/, /^Consequence/, /^Team/, /^Sensitivity/]) {
      const box = (await form.getByLabel(label).boundingBox())!;
      lefts.push(Math.round(box.x));
      tops.push(box.y);
    }
    expect(new Set(lefts).size).toBe(1);
    expect([...tops].sort((first, second) => first - second)).toEqual(tops);
  });
});
