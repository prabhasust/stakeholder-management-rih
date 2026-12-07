// F-023 T072, T080 (TS-27; NFR-002, NFR-UX-01, NFR-UX-03, NFR-UX-04, NFR-UX-06, FR-030): every risk screen and dialog
// passes the automated accessibility checks at a desktop, a tablet and a phone width; the matrix keeps its contrast in
// the light, dark and contrast sets; and the form is one column on a phone.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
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

const SCREENS: ReadonlyArray<[string, () => string, string]> = [
  ["register table", () => "/risks", "risk-table"],
  ["register matrix", () => "/risks?view=matrix", "risk-matrix-view"],
  ["escalated risks", () => "/risks?escalated=true&status=all", "escalated-risks"],
  ["risk page", () => `/risks/${packRisk("RSK-TWICE").id}`, "risk-history-card"],
  ["new risk", () => "/risks/new", "risk-form"],
  ["edit risk", () => `/risks/${packRisk("RSK-READY").id}/edit`, "risk-form"],
];

for (const [width, height] of WIDTHS) {
  test.describe(`at ${width} px`, () => {
    test.use({ viewport: { width, height } });

    for (const [name, path, testId] of SCREENS) {
      test(`nfr_ux_01 ${name} has no accessibility violations`, async ({ page }) => {
        await openAs(page, "lead", path());
        await expect(page.getByTestId(testId).first()).toBeVisible();
        await expectNoViolations(page, name);
        await expectNoSidewaysScroll(page, name);
      });
    }
  });
}

async function fromMenu(page: Page, item: string): Promise<void> {
  await page.getByRole("button", { name: "More actions", exact: true }).click();
  await page.getByRole("menuitem", { name: item }).click();
}

const click = (page: Page, name: string) => page.getByRole("button", { name, exact: true }).first().click();

// [dialog, the risk it is opened on, how it is opened, its test id]
const DIALOGS: ReadonlyArray<[string, string, (page: Page) => Promise<void>, string]> = [
  ["escalate", "RSK-READY", (page) => click(page, "Escalate"), "risk-escalate-dialog"],
  ["clear escalation", "RSK-ESC-ELT", (page) => click(page, "Clear escalation"), "risk-clear-dialog"],
  ["change owner", "RSK-READY", (page) => fromMenu(page, "Change owner"), "owner-picker"],
  ["close", "RSK-READY", (page) => fromMenu(page, "Close risk"), "risk-close-dialog"],
  ["archive", "RSK-READY", (page) => fromMenu(page, "Archive"), "risk-archive-dialog"],
  ["add person", "RSK-READY", (page) => click(page, "Add person"), "risk-add-person-dialog"],
  ["link issue", "RSK-READY", (page) => click(page, "Link issue"), "risk-link-issue-dialog"],
  ["link interaction", "RSK-READY", (page) => click(page, "Link interaction"), "risk-link-interaction-dialog"],
  ["remove person", "RSK-READY", (page) => page.getByTestId("risk-people-card").getByRole("button", { name: /^Remove / }).first().click(), "risk-remove-person-dialog"],
  ["unlink record", "RSK-READY", (page) => page.getByRole("button", { name: /^Unlink / }).first().click(), "risk-unlink-dialog"],
];

for (const [width, height] of WIDTHS) {
  test.describe(`dialogs at ${width} px`, () => {
    test.use({ viewport: { width, height } });

    for (const [name, caseId, open, testId] of DIALOGS) {
      test(`nfr_ux_01 the ${name} dialog has no accessibility violations and gives focus back`, async ({ page }) => {
        await openAs(page, "lead", `/risks/${packRisk(caseId).id}`);
        await expect(page.getByTestId("risk-page")).toBeVisible();
        await open(page);
        const dialog = page.getByTestId(testId);
        await expect(dialog).toBeVisible();
        await expectNoViolations(page, name);
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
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

  // The matrix, the table and an escalated risk's page: one sign-in each.
  const COLOURED = SCREENS.filter(([name]) => ["register matrix", "register table", "risk page"].includes(name));

  for (const set of ["light", "dark", "contrast"] as const) {
    for (const [name, path, testId] of COLOURED) {
      test(`nfr_ux_03 the ${name} keeps its contrast in ${set}`, async ({ page }) => {
        await openAs(page, "lead", path());
        await expect(page.getByTestId(testId).first()).toBeVisible();
        await wearValueSet(page, set);
        await expectNoViolations(page, `${name} in ${set}`);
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
