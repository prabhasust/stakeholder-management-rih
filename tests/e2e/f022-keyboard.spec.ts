// F-022 T065 (T-A11Y-02; NFR-002, NFR-UX-01, NFR-UX-06): every action of the issue and library screens is reachable by keyboard alone, the focused control
// shows a visible focus indicator, a status is shown in words and not by colour alone. Signed in as the plan's owner, at 1280 px.
// NOT RUN in the build session: the started system stops at the GEN-034 review record, which a person writes (implementation-notes.md).
import { expect, test, type Page } from "@playwright/test";
import { APPROVAL_WORDS } from "../../apps/web/src/features/message-library/library-messages";
import { laidIssue, messageLayout } from "../support/issue-doors";
import { laidPosition } from "../support/position-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });

const MOST_TABS = 80;

/** Presses Tab until the control with this name has focus; fails when it is not reached, and checks the focus shows. */
async function tabTo(page: Page, name: string | RegExp): Promise<void> {
  for (let step = 0; step < MOST_TABS; step += 1) {
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    const label = (await focused.getAttribute("aria-label")) ?? (await focused.innerText().catch(() => ""));
    if (typeof name === "string" ? label.trim() === name : name.test(label)) {
      // A focus indicator is an outline or a box shadow that is not "none" (the design system's own rule, F-050).
      const style = await focused.evaluate((element) => { const css = getComputedStyle(element); return { outline: css.outlineStyle, width: css.outlineWidth, shadow: css.boxShadow }; });
      expect(style.outline !== "none" && style.width !== "0px" || style.shadow !== "none", `focus indicator on ${String(name)}`).toBe(true);
      return;
    }
  }
  throw new Error(`Tab did not reach ${String(name)} in ${MOST_TABS} presses`);
}

const owner = () => messageLayout().userIds.owner;

test("nfr_ux_06 the issue list: a card opens with Enter, and the type chip and status are words", async ({ page }) => {
  await signInAsSeeded(page, owner());
  await moveTo(page, "/issues");
  await expect(page.getByTestId("issue-list")).toBeVisible({ timeout: 30_000 });
  const first = page.getByTestId("issue-card").first();
  await expect(first.getByTestId("issue-type-chip")).not.toBeEmpty();
  await expect(first.getByTestId("issue-status")).toHaveText(/open|closed/i);
  await tabTo(page, new RegExp(laidIssue("ML-101").title.slice(0, 20)));
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("issue-page")).toBeVisible();
});

test("nfr_ux_06 the library: a position card opens with Enter and its status is a word", async ({ page }) => {
  await signInAsSeeded(page, owner());
  await moveTo(page, "/positions");
  await expect(page.getByTestId("library")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId("position-card").first().getByTestId("position-status")).not.toBeEmpty();
  await tabTo(page, new RegExp(laidPosition("ML-208").title.slice(0, 20)));
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("position-page")).toBeVisible();
});

test("nfr_ux_06 the position page: the owner reaches New version or Edit draft by Tab, opens the editor with Enter and leaves it with Escape", async ({ page }) => {
  await signInAsSeeded(page, owner());
  await moveTo(page, `/positions/${laidPosition("ML-204").id}`);
  await expect(page.getByTestId("position-page")).toBeVisible({ timeout: 30_000 });
  await tabTo(page, APPROVAL_WORDS.edit);
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("version-editor")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("version-editor")).toHaveCount(0);
});

test("nfr_ux_06 a decision dialog traps focus, takes Escape, and gives focus back to the button that opened it", async ({ page }) => {
  await signInAsSeeded(page, messageLayout().userIds.approverNamed);
  await moveTo(page, `/positions/${laidPosition("ML-201").id}`);
  await expect(page.getByTestId("position-page")).toBeVisible({ timeout: 30_000 });
  await tabTo(page, APPROVAL_WORDS.approve);
  await page.keyboard.press("Enter");
  const dialog = page.getByTestId("decision-dialog");
  await expect(dialog).toBeVisible();
  for (let step = 0; step < 6; step += 1) {
    await page.keyboard.press("Tab");
    // A native modal dialog hands Tab to the browser at its last control, so focus may sit on the body for one press; what must never happen
    // is focus on page content behind the dialog (the rule design-register-theme.spec.ts uses for the other modal cards).
    const behind = await dialog.evaluate((element) => document.activeElement !== document.body && !element.contains(document.activeElement));
    expect(behind, `Tab ${step + 1} stays out of the page behind the dialog`).toBe(false);
  }
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.locator(":focus")).toHaveText(APPROVAL_WORDS.approve);
});
