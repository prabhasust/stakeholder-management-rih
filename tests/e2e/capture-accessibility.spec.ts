// F-018 T073 (TS-40; FR-031, NFR-UX-01, NFR-UX-04, NFR-UX-05, NFR-UX-09): capture with the keyboard only, with a focus
// ring that can be seen; dates and Canberra times; the word "scope" nowhere; and no serious accessibility finding.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { captureRowsById } from "../support/ai-capture-pack";
import { hubUsers } from "../support/register-pack";
import { offerNoMeetings, saveEmail, signInAsCaptureUser, userOf } from "./capture-support";
import { moveTo, resetRecords, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(async ({ request }) => resetRecords(request));

/**
 * A seeded engager who owns no capture item. Pack 2.17.0 (F-020) seeds items into the inbox of the user of case CAP-C26,
 * which this test used for its empty inbox, so the user is now found from the pack instead of named.
 */
function userWithEmptyInbox(): string {
  const owners = new Set([...captureRowsById().values()].map((row) => String(row._srih_user_value)));
  const user = hubUsers().find((candidate) => candidate.roles.includes("engager") && !owners.has(candidate.hubUserId));
  if (user === undefined) throw new Error("The pack has no engager with an empty capture inbox.");
  return user.hubUserId;
}

const LETTER = "CAP-C01-letter-from-known-stakeholder";
const LEAD = "CAP-C35-se-lead-inbox-at-T";
const MOST_TABS = 120;

/** Presses Tab until the control has focus, checking at each stop that the focus ring can be seen. */
async function tabTo(page: Page, target: Locator): Promise<void> {
  for (let presses = 0; presses < MOST_TABS; presses += 1) {
    if (await target.evaluate((element) => element === document.activeElement).catch(() => false)) return;
    await page.keyboard.press("Tab");
    const ring = await page.evaluate(() => {
      const focused = document.activeElement;
      if (focused === null || focused === document.body) return "solid";
      return getComputedStyle(focused).outlineStyle;
    });
    expect(ring, await page.evaluate(() => document.activeElement?.outerHTML.slice(0, 120))).not.toBe("none");
  }
  throw new Error("The control was not reached with Tab.");
}

/** Whether the focused control is clear of the action bar fixed at the foot. */
const focusClearOfBar = (page: Page) => page.evaluate(() => {
  const bar = document.querySelector("[data-testid='capture-action-bar']");
  const focused = document.activeElement;
  if (bar === null || focused === null || bar.contains(focused)) return true;
  return focused.getBoundingClientRect().top < bar.getBoundingClientRect().top;
});

async function expectNoSeriousFindings(page: Page, label: string): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const serious = results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
  expect(serious.flatMap((violation) => violation.nodes.map((node) => `${violation.id} at ${node.target.join(" ")}`)), label).toEqual([]);
}

const expectNoScopeWord = async (page: Page) => expect(await page.locator("body").innerText()).not.toMatch(/\bscope\b/i);

test("TS-40 the list, the review and a dismiss work with the keyboard only", async ({ page }) => {
  await offerNoMeetings(page);
  await signInAsCaptureUser(page, userOf(LEAD));
  await moveTo(page, "/capture-inbox");
  const options = page.getByRole("listbox", { name: "Items to confirm" }).getByRole("option");
  await expect(options).toHaveCount(5);

  await tabTo(page, options.first());
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(options.nth(1)).toHaveAttribute("aria-selected", "true");
  const review = page.getByTestId("capture-review");
  await expect(review.getByRole("region", { name: "Review record" })).toBeVisible();

  // Dates read "27 Nov 2026" in the list and the headline, and a status is a word as well as a colour.
  // The list says how long ago with the full date on hover, as on Home (owner, 15 Dec 2026).
  await expect(options.first().locator("[title]").first()).toHaveAttribute("title", /^\d{1,2} (Oct|Nov|Dec) 2026$/);
  await expect(review.getByText("Not saved", { exact: true })).toBeVisible();
  await expect(review.locator("[aria-current='step']")).toHaveText(/Review/);
  await expectNoScopeWord(page);

  for (const label of ["Title (Required)", "Sensitivity (Required)"]) {
    await tabTo(page, review.getByLabel(label));
    expect(await focusClearOfBar(page), label).toBe(true);
  }
  await tabTo(page, review.getByRole("button", { name: /^(Discard|Dismiss)$/ }));
  await page.keyboard.press("Enter");
  const question = page.getByRole("dialog");
  await tabTo(page, question.getByRole("button", { name: /^(Discard|Dismiss)$/ }));
  await page.keyboard.press("Enter");
  await expect(options).toHaveCount(4);
});

test("TS-40 a confirm works with the keyboard only", async ({ page }) => {
  await offerNoMeetings(page);
  const authorization = await signInAsCaptureUser(page, userOf(LETTER));
  const itemId = await saveEmail(page, authorization, LETTER);
  await moveTo(page, `/capture-inbox/${itemId}`);
  const form = page.getByRole("region", { name: "Review record" });
  await expect(form).toBeVisible();

  await tabTo(page, form.getByLabel("Add someone"));
  await page.keyboard.type("Synth Internal");
  await page.keyboard.press("Enter");
  const found = form.getByRole("button", { name: /^Add Synth Internal/ }).first();
  await expect(found).toBeVisible();
  await tabTo(page, found);
  await page.keyboard.press("Enter");
  // Typing in a closed select chooses the option that starts with those letters.
  const roles = form.getByLabel(/^Role for /);
  await expect(roles).toHaveCount(2);
  await roles.first().focus();
  await page.keyboard.type("Policy");
  await form.getByLabel(/^Role for Synth Internal/).focus();
  await page.keyboard.type("Distributor");
  await form.getByLabel("Sensitivity (Required)").focus();
  await page.keyboard.type("General");
  await tabTo(page, page.getByRole("button", { name: "Confirm and save" }));
  await page.keyboard.press("Enter");
  await expect(page.getByText("Saved as an interaction.")).toBeVisible();
});

test("TS-40 the empty inbox, Add notes and the profile have no serious finding and work with the keyboard", async ({ page }) => {
  await offerNoMeetings(page);
  await signInAsCaptureUser(page, userWithEmptyInbox());
  await moveTo(page, "/capture-inbox");
  await expect(page.getByText(/^Nothing to confirm\./)).toBeVisible();
  await expectNoSeriousFindings(page, "CAP-02 empty inbox");

  await tabTo(page, page.getByRole("button", { name: "Add notes" }));
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Add notes" });
  await expect(dialog).toBeVisible();
  await expectNoSeriousFindings(page, "CAP-06 add notes");
  await tabTo(page, dialog.getByLabel("Notes"));
  await page.keyboard.type("Typed with the keyboard.");
  await tabTo(page, dialog.getByRole("button", { name: "Add to capture inbox" }));
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("capture-review")).toBeVisible();
  await expectNoScopeWord(page);

  await moveTo(page, "/profile");
  await expect(page.getByRole("region", { name: "Your capture rate" })).toBeVisible();
  await tabTo(page, page.getByLabel("From"));
  await expectNoSeriousFindings(page, "CAP-15 profile");
  await expectNoScopeWord(page);
});

test("TS-40 a review has no serious finding, and its times are Canberra times", async ({ page }) => {
  await offerNoMeetings(page);
  const authorization = await signInAsCaptureUser(page, userOf(LETTER));
  const itemId = await saveEmail(page, authorization, LETTER);
  await moveTo(page, `/capture-inbox/${itemId}`);
  await expect(page.getByTestId("capture-review").getByRole("region", { name: "Original email" })).toContainText("From");
  await expect(page.getByText("Opening the original…")).toHaveCount(0);
  await expectNoSeriousFindings(page, "CAP-03 email review");
  await expectNoScopeWord(page);
  await expect(page.getByRole("region", { name: "Original email" })).toContainText(/\d{1,2} [A-Z][a-z]{2} 2026,? \d{1,2}:\d{2}/);
});
