// T029 (F-028 US8; FR-028, NFR-002, NFR-UX-01, NFR-UX-03 to NFR-UX-07, NFR-UX-09; T-AXE-01, T-KBD-01, T-LAYOUT-01,
// T-SR-01): the Ask pane works with a keyboard and a screen reader, lays out by width, and has no automated
// accessibility violation, in the browser form and the Teams form. The independent audit is F-036's. Synthetic data only.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ask, openAskPane, signInAsAsker } from "./ask-pane-support";

const WIDTHS = [1280, 1000, 375] as const;
const QUESTION = 'What does the hub hold on "Joint working group preparation"?';

/** The button that opens the pane at this width: the header, or the bottom bar when the page is narrow. */
const openerAt = (width: number, teams: boolean) => (width < 768 ? "bottom-bar-ask" : teams ? "teams-bar-ask" : "header-ask");

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(results.violations.flatMap((violation) => violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}`))).toEqual([]);
}

async function open(page: Page, width: number, teams: boolean): Promise<void> {
  // 900 px high is taller than the page, so the sticky bottom bar floats part-way up the screen (F-010's layout); the
  // pane must still stop at the bar's top (useAboveBottomBar).
  await page.setViewportSize({ width, height: 900 });
  await signInAsAsker(page);
  if (teams) {
    await page.goto("/?host=teams");
    await expect(page.getByTestId("teams-bar")).toBeVisible();
  }
  await page.getByTestId(openerAt(width, teams)).click();
  await expect(page.getByTestId("ask-pane")).toBeVisible();
}

for (const teams of [false, true]) {
  for (const width of WIDTHS) {
    const form = teams ? "Teams form" : "browser";
    test(`T-AXE-01 ${form} at ${width} px: no violation closed, empty, working, with an answer and with a message`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 900 });
      await signInAsAsker(page);
      if (teams) await page.goto("/?host=teams");
      await expectNoViolations(page);

      await page.getByTestId(openerAt(width, teams)).click();
      await expect(page.getByTestId("ask-pane")).toBeVisible();
      await expectNoViolations(page);

      // Working: the reply is held back until the check has run.
      let release: () => void = () => undefined;
      const held = new Promise<void>((resolve) => { release = resolve; });
      await page.route("**/api/v1/assistant/questions", async (route) => { await held; await route.continue(); });
      await page.getByTestId("ask-question").fill(QUESTION);
      await page.getByTestId("ask-submit").click();
      await expect(page.getByTestId("ask-working")).toBeVisible();
      await expectNoViolations(page);
      release();
      await expect(page.getByTestId("ask-working")).toHaveCount(0);
      await expectNoViolations(page);

      // A message: an empty question shows MSG-QUESTION-EMPTY beside the box.
      await page.getByTestId("ask-submit").click();
      await expect(page.getByTestId("ask-input-message")).toBeVisible();
      await expectNoViolations(page);
    });
  }
}

test("T-KBD-01: with the keyboard only, open the pane, ask, reach a source and open it, then close with Esc and get focus back", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await signInAsAsker(page);
  await page.getByTestId("header-ask").focus();
  await expect(page.getByTestId("header-ask")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("ask-question")).toBeFocused();

  await page.keyboard.type(QUESTION);
  await page.keyboard.press("Control+Enter");
  await expect(page.getByTestId("ask-working")).toHaveCount(0);

  // The shared focus style shows on the control that has focus (an outline, not none).
  const source = page.getByTestId("ask-source").first();
  test.skip((await source.count()) === 0, "this account is shown a fixed message for this question");
  await source.focus();
  await expect(source).toBeFocused();
  expect(await source.evaluate((node) => getComputedStyle(node).outlineStyle)).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/records\//);

  // The pane stays open across a page move (it sits above the page). Back in the pane: Esc closes it and focus returns
  // to the control that opened it.
  await page.goBack();
  await expect(page.getByTestId("ask-pane")).toBeVisible();
  await page.getByTestId("ask-question").focus();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("ask-pane")).toHaveCount(0);
  await expect(page.getByTestId("header-ask")).toBeFocused();
});

test("T-KBD-01: Enter in the question box adds a line and asks nothing", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  await page.getByTestId("ask-question").fill("First line");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Second line");
  await expect(page.getByTestId("ask-question")).toHaveValue("First line\nSecond line");
  await expect(page.getByTestId("ask-exchange")).toHaveCount(0);
});

test("T-LAYOUT-01 at 1280 px the pane and the page do not overlap", async ({ page }) => {
  await open(page, 1280, false);
  const pane = await page.getByTestId("ask-pane").boundingBox();
  const main = await page.locator("main").first().boundingBox();
  expect(pane && main).toBeTruthy();
  expect((main as { x: number; width: number }).x + (main as { x: number; width: number }).width).toBeLessThanOrEqual((pane as { x: number }).x + 1);
});

test("T-LAYOUT-01 at 1000 px the pane overlays the page without blocking it", async ({ page }) => {
  await open(page, 1000, false);
  expect(await page.getByTestId("ask-pane").evaluate((node) => getComputedStyle(node).position)).toBe("fixed");
  // The page still takes a click: the point at the left of the page is the page's own, not the pane's, and the pane is
  // not modal (no `aria-modal`, so a screen reader can still reach the page).
  const pointIsPages = await page.evaluate(() => document.elementFromPoint(100, 300)?.closest("[data-testid='ask-pane']") === null);
  expect(pointIsPages).toBe(true);
  await expect(page.getByTestId("ask-pane")).not.toHaveAttribute("aria-modal", "true");
  const pane = (await page.getByTestId("ask-pane").boundingBox()) as { x: number; width: number };
  expect(pane.x + pane.width).toBeGreaterThan(1000 - 1);
});

test("T-LAYOUT-01 at 375 px the pane is full width above the bottom bar", async ({ page }) => {
  await open(page, 375, false);
  const pane = (await page.getByTestId("ask-pane").boundingBox()) as { x: number; y: number; width: number; height: number };
  const bar = (await page.getByTestId("bottom-bar").boundingBox()) as { y: number };
  expect(pane.x).toBe(0);
  expect(pane.width).toBe(375);
  expect(pane.y + pane.height).toBeLessThanOrEqual(bar.y + 1);
});

test("T-SR-01: the status line reads 'Answer ready', and the AI label's name has AI with its icon hidden", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  await ask(page, QUESTION);
  test.skip((await page.getByTestId("ask-answer-text").count()) === 0, "this account is shown a fixed message for this question");
  await expect(page.getByTestId("ask-status")).toHaveText("Answer ready");
  await expect(page.getByTestId("ask-status")).toHaveAttribute("role", "status");
  await expect(page.getByTestId("ask-ai-label")).toContainText("AI");
  expect(await page.getByTestId("ask-ai-label").locator("[aria-hidden='true']").count()).toBeGreaterThan(0);
});
