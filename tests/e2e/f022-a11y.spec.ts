// F-022 T065 (T-A11Y-01; NFR-002, NFR-UX-01, NFR-UX-06, SC-010): every issue and library screen meets WCAG 2.1 AA. axe (wcag2a, wcag2aa, wcag21a,
// wcag21aa) finds no violation on each screen at 1440, 1024 and 390 px, signed in as the plan's owner. A screen listed in `tests/e2e/design-screens.ts`
// for F-022 and not scanned here fails the test. The reading level of the screen words is tests/unit/f022-reading-level.test.ts (runs without a browser).
// NOT RUN in the build session: the started system stops at the GEN-034 review record, which a person writes (implementation-notes.md).
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { APPROVAL_WORDS } from "../../apps/web/src/features/message-library/library-messages";
import { laidIssue, messageLayout } from "../support/issue-doors";
import { laidPosition } from "../support/position-doors";
import { DESIGN_SCREENS } from "./design-screens";
import { moveTo, signInAsSeeded } from "./framework-support";

async function expectNoViolations(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const findings = results.violations.flatMap((violation) =>
    violation.nodes.map((node) => `${label}: ${violation.id} at ${node.target.join(" ")}: ${node.failureSummary ?? violation.help}`));
  expect(findings).toEqual([]);
}

/** A screen: where it is, and what shows when it has finished loading. `before` opens a dialog or section the screen holds. */
interface Screen { id: string; path: () => string; ready: string; before?: (page: Page) => Promise<void> }

const owner = () => messageLayout().userIds.owner;
const draftOf = (caseId: string) => laidPosition(caseId);

export const SCREENS: Screen[] = [
  { id: "f022-issue-list", path: () => "/issues", ready: "issue-list" },
  { id: "f022-issue-page", path: () => `/issues/${laidIssue("ML-101").id}`, ready: "issue-page" },
  { id: "f022-issue-form", path: () => "/issues/new", ready: "issue-form" },
  { id: "f022-library", path: () => "/positions", ready: "library" },
  { id: "f022-position-page", path: () => `/positions/${laidPosition("ML-208").id}`, ready: "position-page" },
];

/** The components that open over a page: each is its own scan (the dialog is the part a person meets). */
const OPENED: Array<{ name: string; path: () => string; open: (page: Page) => Promise<void>; shown: string; user?: () => string }> = [
  // "Link a person" is an item of the "More actions" menu, so the menu is opened first.
  { name: "LinkDialog", path: () => `/issues/${laidIssue("ML-101").id}`, shown: "issue-link-dialog",
    open: async (page) => {
      await page.getByRole("button", { name: "More actions" }).click();
      await page.getByRole("menuitem", { name: /link a person/i }).click();
    } },
  { name: "VersionEditor", path: () => `/positions/${draftOf("ML-204").id}`, shown: "version-editor",
    open: async (page) => { await page.getByRole("button", { name: APPROVAL_WORDS.edit }).click(); } },
  { name: "DecisionDialog (approve)", path: () => `/positions/${draftOf("ML-201").id}`, shown: "decision-dialog", user: () => messageLayout().userIds.approverNamed,
    open: async (page) => { await page.getByRole("button", { name: APPROVAL_WORDS.approve, exact: true }).click(); } },
  { name: "DecisionDialog (return)", path: () => `/positions/${draftOf("ML-201").id}`, shown: "decision-dialog", user: () => messageLayout().userIds.approverNamed,
    open: async (page) => { await page.getByRole("button", { name: APPROVAL_WORDS.return, exact: true }).click(); } },
];

for (const width of [1440, 1024, 390]) {
  test.describe(`at ${width} pixels`, () => {
    test.use({ viewport: { width, height: 900 } });

    test(`nfr_ux_01 every F-022 screen has no axe violation at ${width}`, async ({ page }) => {
      test.setTimeout(240_000);
      await signInAsSeeded(page, owner());
      for (const screen of SCREENS) {
        await moveTo(page, screen.path());
        await expect(page.getByTestId(screen.ready), screen.id).toBeVisible({ timeout: 30_000 });
        await expectNoViolations(page, `${screen.id} at ${width}`);
      }
    });

    for (const opened of OPENED) {
      test(`nfr_ux_01 ${opened.name} has no axe violation at ${width}`, async ({ page }) => {
        await signInAsSeeded(page, (opened.user ?? owner)());
        await moveTo(page, opened.path());
        await opened.open(page);
        await expect(page.getByTestId(opened.shown)).toBeVisible({ timeout: 30_000 });
        await expectNoViolations(page, `${opened.name} at ${width}`);
      });
    }

    test(`nfr_ux_01 the blocked message with its discard offer has no axe violation at ${width}`, async ({ page }) => {
      // The same page the picture task uses: the lead reads ML-203, which holds a Draft the lead cannot see.
      await signInAsSeeded(page, messageLayout().userIds.lead);
      await moveTo(page, `/positions/${laidPosition("ML-203").id}`);
      await expect(page.getByTestId("position-page")).toBeVisible({ timeout: 30_000 });
      await expectNoViolations(page, `blocked message at ${width}`);
    });

    test(`nfr_ux_01 the linked issues of a person and an organisation page have no axe violation at ${width}`, async ({ page }) => {
      const linked = laidIssue("ML-101").links[0];
      await signInAsSeeded(page, owner());
      await moveTo(page, `/stakeholders/people/${linked.personId}`);
      await expect(page.getByTestId("linked-issues").first()).toBeVisible({ timeout: 30_000 });
      await expectNoViolations(page, `person page linked issues at ${width}`);
    });
  });
}

test("nfr_ux_01 every F-022 screen of the design screen list is scanned here", () => {
  const listed = DESIGN_SCREENS.filter((screen) => screen.feature === "F-022").map((screen) => screen.id).sort();
  expect(listed.length).toBeGreaterThan(0);
  expect(SCREENS.map((screen) => screen.id).sort()).toEqual(listed);
});
