// F-020 T066 (TS T-SCR-02; FR-032, NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-06, NFR-UX-09): the AI parts of the review with the
// keyboard only, and with no serious or critical accessibility finding.
//   - Tab reaches, in reading order and with a focus ring that can be seen: "Accept all suggestions", then each value's Accept, Edit
//     and Reject, then each draft commitment's due date, owner and Reject
//   - accept, edit, reject, "Accept all suggestions" and a draft's Reject all work with Enter on the focused control
//   - axe reports nothing serious or critical on AIC-02 (full proposal), AIC-05 (a draft that needs a date) and AIC-06 (sentiment
//     with its reminder)
// The user, the item and the values come from the AI capture answer key (tests/e2e/ai-capture-support.ts), never typed here.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { AIC_STATES, PROPOSAL_WAIT, openShowcase, valueRows, type AicId } from "./ai-capture-states";
import { everyFieldSuggest } from "./ai-capture-support";
import { resetRecords, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(async ({ request }) => {
  await resetRecords(request);
  await everyFieldSuggest(request);
});

const MOST_TABS = 150;

/** Whether the focused control has a focus ring a person can see. */
const focusRing = (page: Page) => page.evaluate(() => {
  const focused = document.activeElement;
  if (focused === null || focused === document.body) return "none";
  const style = getComputedStyle(focused);
  return style.outlineStyle !== "none" && style.outlineWidth !== "0px" ? "visible" : "none";
});

/** Presses Tab until the control has focus, checking at each stop that the focus ring can be seen. */
async function tabTo(page: Page, target: Locator): Promise<void> {
  for (let presses = 0; presses < MOST_TABS; presses += 1) {
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) return;
    await page.keyboard.press("Tab");
    expect(await focusRing(page), await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120))).toBe("visible");
  }
  throw new Error("The control was not reached with Tab.");
}

/** One stop of the focus: what it is called and where it sits on the page. */
interface Stop { name: string; top: number; left: number }

/** Tabs from "Accept all suggestions" to the last control of the suggested record and lists every stop on the way. */
async function stopsOfTheCard(page: Page, card: Locator): Promise<Stop[]> {
  const acceptAll = card.getByRole("button", { name: "Accept all suggestions" });
  await tabTo(page, acceptAll);
  const stops: Stop[] = [];
  for (let presses = 0; presses < MOST_TABS; presses += 1) {
    const inCard = await card.evaluate((element) => element.contains(document.activeElement));
    if (!inCard) break;
    stops.push(await page.evaluate(() => {
      const focused = document.activeElement as HTMLElement;
      const box = focused.getBoundingClientRect();
      const label = (focused as HTMLInputElement).labels?.[0]?.textContent?.trim();
      return { name: focused.getAttribute("aria-label") ?? label ?? focused.textContent?.trim() ?? "", top: Math.round(box.top + window.scrollY), left: Math.round(box.left) };
    }));
    await page.keyboard.press("Tab");
    expect(await focusRing(page)).toBe("visible");
  }
  return stops;
}

async function expectNoSeriousFindings(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
  // The check's own message says which colours and what ratio, so a finding can be fixed without a second run.
  expect(serious.flatMap((violation) => violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}: ${node.any[0]?.message ?? ""}`)), label).toEqual([]);
}

test("T-SCR-02 every control of the suggested record is reached with Tab, in reading order, with a visible focus ring", async ({ page }) => {
  await openShowcase(page);
  const card = page.getByRole("region", { name: "Review suggested record" });
  const stops = await stopsOfTheCard(page, card);

  expect(stops[0].name).toBe("Accept all suggestions");
  const names = stops.map((stop) => stop.name);
  // Each value is decided with Accept, Edit and Reject, in that order; a draft has its due date, owner and Reject.
  const summary = names.findIndex((name) => /^Accept summary/i.test(name));
  expect(summary, `a summary Accept in ${names.join(" | ")}`).toBeGreaterThan(0);
  expect(names[summary + 1]).toMatch(/^Edit summary/i);
  expect(names[summary + 2]).toMatch(/^Reject summary/i);
  const draftControls = ["Due date", "Choose owner", "Reject draft commitment"].map((start) => names.findIndex((name, index) => index > summary && name.startsWith(start)));
  expect(draftControls.every((index) => index > summary), `draft controls in ${names.join(" | ")}`).toBe(true);
  expect(draftControls).toEqual([...draftControls].sort((a, b) => a - b));
  // Reading order: each stop is no higher on the page than the one before it (two on one line may share a height).
  for (let at = 1; at < stops.length; at += 1) {
    expect(stops[at].top, `${stops[at - 1].name} then ${stops[at].name}`).toBeGreaterThanOrEqual(stops[at - 1].top - 2);
  }
});

test("T-SCR-02 accept all, edit, reject and a draft's reject work with Enter on the focused control", async ({ page }) => {
  await openShowcase(page);
  const card = page.getByRole("region", { name: "Review suggested record" });
  const marks = card.getByTestId("ai-mark");

  await tabTo(page, card.getByRole("button", { name: "Accept all suggestions" }));
  await page.keyboard.press("Enter");
  await expect(marks.first()).toHaveText("Accepted");

  const summary = valueRows(page, "Summary").first();
  await tabTo(page, summary.getByRole("button", { name: /^Edit/ }));
  await page.keyboard.press("Enter");
  const text = summary.getByRole("textbox", { name: /^Edit/ });
  await tabTo(page, text);
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Typed with the keyboard only.");
  await tabTo(page, summary.getByRole("button", { name: "Save edit" }));
  await page.keyboard.press("Enter");
  await expect(summary.getByTestId("ai-mark")).toHaveText("Edited");

  const topic = valueRows(page, "Topic").first();
  await tabTo(page, topic.getByRole("button", { name: /^Reject/ }));
  await page.keyboard.press("Enter");
  await expect(topic.getByTestId("ai-mark")).toHaveText("Rejected");

  const draft = valueRows(page, "Draft commitment").first();
  await tabTo(page, draft.getByRole("button", { name: /^Reject/ }));
  await page.keyboard.press("Enter");
  await expect(draft.getByTestId("ai-mark")).toHaveText("Rejected");
});

for (const id of ["AIC-02", "AIC-05", "AIC-06"] as AicId[]) {
  test(`T-SCR-02 ${id} has no serious or critical accessibility finding`, async ({ page, request }) => {
    await AIC_STATES.find((state) => state.id === id)!.reach(page, request);
    await expect(page.getByRole("region", { name: "Review suggested record" })).toBeVisible(PROPOSAL_WAIT);
    await expectNoSeriousFindings(page, id);
  });
}
