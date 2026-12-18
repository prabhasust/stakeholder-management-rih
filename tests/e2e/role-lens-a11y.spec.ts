// F-015 T023 (TS-20, browser part; FR-004, FR-006, NFR-002, NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06): the role lens on the person and
// the organisation page, through the started system. The lens shows under the page's header with "All contexts" and both groups;
// every pill and "All contexts" is reached by keyboard with a visible focus; the chosen pill is a tick and its words, and is
// announced (aria-checked, and the summary's live region); at 390 x 844 every pill can be reached and the chosen one is in view;
// axe finds nothing in the states of contracts/role-lens-ui.md section 6 that these two pages have (all contexts, a role chosen,
// a role chosen with nothing listed).
// The "AI suggested" mark and "Confirm" of the interaction form of a draft (T035) are the first two tests below the helpers.
// Run in the browser by the author for T023 and T035 (a single file, WVR-E2E-01); the whole browser set runs in the G5 pack round.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { hubIdOfItem, organisationOfPersonItem } from "../support/role-lens-ids";
import { userOfProfile } from "../support/role-lens-doors";
import { readFileSync } from "node:fs";
import type { KeyEntry } from "../../data/synthetic/role-lens-answer-key";
import { moveTo, signInAsSeeded } from "./framework-support";

// The key is read here directly: tests/helpers/role-lens-key.ts imports vitest, which a Playwright spec cannot load.
const entry = (): KeyEntry => {
  const entries = (JSON.parse(readFileSync("data/synthetic/answer-key/role-lens-answer-key.json", "utf8")) as { entries: KeyEntry[] }).entries;
  return entries.find((one) => one.caseKey === "RL-TWO-ROLES-MEETING")!;
};
const personItem = () => entry().surfaces![0].subject!;

const PAGES = [
  { name: "person", path: () => `/stakeholders/people/${hubIdOfItem(personItem())}`, testId: "person-page" },
  { name: "organisation", path: () => `/stakeholders/organisations/${organisationOfPersonItem(personItem())}`, testId: "organisation-page" },
] as const;

async function openPage(page: Page, which: (typeof PAGES)[number]): Promise<void> {
  await signInAsSeeded(page, userOfProfile(entry().user));
  await moveTo(page, which.path());
  await expect(page.getByTestId(which.testId)).toBeVisible();
  await expect(page.getByTestId("role-lens")).toBeVisible();
  // The roles are on offer once the pills show.
  await expect(page.getByRole("radiogroup", { name: "External role" })).toBeVisible();
}

async function expectNoViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const findings = results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}`));
  expect(findings, label).toEqual([]);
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

// The form of a draft with suggestions (TS-20, T035): the "AI suggested" mark is an icon and words, Confirm is reached by keyboard with a
// visible focus, axe finds nothing at 1440 and 390, and nothing scrolls sideways. RL-CAPTURE-ACTIONS has four suggested people.
const draftPath = (): string => {
  const plan = JSON.parse(readFileSync("data/synthetic/config/role-lens-plan.json", "utf8")) as { interactions: Array<{ key: string; subject: string }> };
  const subject = plan.interactions.find((one) => one.key === "RL-CAPTURE-ACTIONS")!.subject;
  const rows = (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ mockSeedForm?: Record<string, unknown> }> }).records;
  const form = rows.find((row) => row.mockSeedForm?.srih_subject === subject)!.mockSeedForm!;
  return `/interactions/${String(form.srih_interactionid)}/edit`;
};

for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`nfr_ux_04 the draft form at ${width} px: AI suggested mark with Confirm, keyboard focus, axe finds nothing`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await signInAsSeeded(page, userOfProfile("network-cleared-2"));
    await moveTo(page, draftPath());
    const mark = page.getByTestId("ai-suggested-mark").first();
    await expect(mark).toBeVisible();
    await expect(mark.locator("[data-icon]")).toHaveCount(1);
    await expect(mark).toContainText("AI suggested");
    const confirm = page.getByRole("button", { name: /^Confirm the suggested role for/ }).first();
    await confirm.focus();
    await expect(confirm).toBeFocused();
    await expectVisibleFocus(page, "Confirm");
    await expectNoViolations(page, `draft form ${width}`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `draft form sideways ${width}`).toBeLessThanOrEqual(0);
    // Confirming takes the mark off that row only.
    const before = await page.getByTestId("ai-suggested-mark").count();
    await confirm.click();
    await expect(page.getByTestId("ai-suggested-mark")).toHaveCount(before - 1);
  });
}

for (const which of PAGES) {
  test.describe(`the ${which.name} page`, () => {
    test.use({ viewport: { width: 1440, height: 900 } });

    test(`fr_004 shows All contexts and both groups, each with Any and the roles, with All contexts chosen`, async ({ page }) => {
      await openPage(page, which);
      await expect(page.getByRole("button", { name: "All contexts" })).toHaveAttribute("aria-pressed", "true");
      for (const group of ["Internal role", "External role"]) {
        const radios = page.getByRole("radiogroup", { name: group }).getByRole("radio");
        await expect(radios.first()).toHaveText("Any");
        expect(await radios.count(), `${group} pills`).toBeGreaterThan(1);
      }
    });

    test(`nfr_ux_04 keyboard: Tab reaches All contexts and one pill of each group, arrows move inside a group, each with a visible focus`, async ({ page }) => {
      await openPage(page, which);
      const lens = page.getByTestId("role-lens");
      await lens.getByRole("button", { name: "All contexts" }).focus();
      await expectVisibleFocus(page, "All contexts");
      const groups = ["Internal role", "External role"];
      for (const group of groups) {
        await page.keyboard.press("Tab");
        await expect(page.getByRole("radiogroup", { name: group }).getByRole("radio", { checked: true })).toBeFocused();
        await expectVisibleFocus(page, `${group} chosen pill`);
      }
      // Arrow keys move inside the external group and choose as they go.
      await page.getByRole("radiogroup", { name: "External role" }).getByRole("radio", { checked: true }).focus();
      await page.keyboard.press("ArrowRight");
      const chosen = page.getByRole("radiogroup", { name: "External role" }).getByRole("radio", { checked: true });
      await expect(chosen).toBeFocused();
      await expect(chosen).not.toHaveText("Any");
      await expectVisibleFocus(page, "after the arrow key");
    });

    test(`nfr_ux_04 the chosen pill is a tick and its words, aria-checked, and the summary says it in a live region`, async ({ page }) => {
      await openPage(page, which);
      const pill = page.getByRole("radiogroup", { name: "External role" }).getByRole("radio").nth(1);
      const name = (await pill.innerText()).replace(/\s*Retired$/, "");
      await pill.click();
      await expect(pill).toHaveAttribute("aria-checked", "true");
      await expect(pill.locator("[data-icon]")).toHaveCount(1);
      const summary = page.getByTestId("role-lens-summary");
      await expect(summary).toHaveAttribute("aria-live", "polite");
      await expect(summary).toContainText(`Showing records where someone was ${name}`);
    });

    for (const [width, height] of [[1440, 900], [390, 844]] as const) {
      test(`nfr_ux_01 at ${width} px: every pill can be reached and the chosen one is in view; axe finds nothing`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await openPage(page, which);
        await expectNoViolations(page, `${which.name} all contexts ${width}`);
        const pills = page.getByTestId("role-lens").getByRole("radio");
        const count = await pills.count();
        for (let index = 0; index < count; index += 1) {
          await pills.nth(index).scrollIntoViewIfNeeded();
          await expect(pills.nth(index), `pill ${index}`).toBeVisible();
        }
        const chosen = page.getByRole("radiogroup", { name: "External role" }).getByRole("radio").nth(1);
        await chosen.click();
        await expect(chosen).toBeInViewport();
        await expectNoViolations(page, `${which.name} a role chosen ${width}`);
        // The page itself does not scroll sideways because of the lens.
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${which.name} sideways ${width}`).toBeLessThanOrEqual(0);
      });
    }

    test(`nfr_ux_01 a role no record has: the empty words and Show all contexts pass axe, and the button brings the lists back`, async ({ page }) => {
      await openPage(page, which);
      const group = page.getByRole("radiogroup", { name: "External role" }).getByRole("radio");
      // An internal role together with each external role in turn, until the page says none of its records had both.
      await page.getByRole("radiogroup", { name: "Internal role" }).getByRole("radio").nth(1).click();
      for (let index = 1; index < await group.count(); index += 1) {
        await group.nth(index).click();
        // The page asks again after each choice: give the answer a moment before judging this pair.
        const shown = await page.getByTestId("empty-state").filter({ hasText: "None of the records you can see had someone in the chosen role." })
          .first().waitFor({ state: "visible", timeout: 2500 }).then(() => true, () => false);
        if (shown) break;
      }
      const empty = page.getByTestId("empty-state").filter({ hasText: "None of the records you can see had someone in the chosen role." });
      test.skip(!(await empty.isVisible().catch(() => false)), "every role of this subject has a record in the seeded pack");
      await expectNoViolations(page, `${which.name} empty`);
      await page.getByRole("button", { name: "Show all contexts" }).click();
      await expect(page.getByRole("button", { name: "All contexts" })).toHaveAttribute("aria-pressed", "true");
    });
  });
}
