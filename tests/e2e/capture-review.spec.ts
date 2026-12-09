// F-018 T047 (TS-19, TS-07; FR-007, FR-014, FR-031, FR-044, SYN-MSY-10): the review screen's parts (design-system.md
// 12.3), with no AI element, the original as plain text, and the words of each state of the original.
import { expect, test, type Page } from "@playwright/test";
import { matchingSwitchedOn, saveEmail, signInAsCaptureUser, userOf } from "./capture-support";
import { moveTo, resetRecords, signInAsSeeded, webMode } from "./framework-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(async ({ request }) => resetRecords(request));

const LETTER = "CAP-C01-letter-from-known-stakeholder";
const UNKNOWN_SENDER = "CAP-C02-unknown-sender";

/** Saves the case's email as its user and opens its review. */
async function openSaved(page: Page, caseId: string): Promise<void> {
  const authorization = await signInAsCaptureUser(page, userOf(caseId));
  const itemId = await saveEmail(page, authorization, caseId);
  await moveTo(page, `/capture-inbox/${itemId}`);
  await expect(page.getByTestId("capture-review")).toBeVisible();
}

test("TS-19 an email's review has every part of the pattern and no AI element", async ({ page }) => {
  await openSaved(page, LETTER);
  const review = page.getByTestId("capture-review");

  await expect(review.getByRole("heading", { level: 2, name: "Letter on depot connection staging" })).toBeVisible();
  await expect(review.getByText(/^Email from .+ · \d{1,2} (Nov|Dec) 2026$/)).toBeVisible();
  await expect(review.getByTestId("status-pill")).toHaveText("Not saved");
  const steps = review.getByRole("list", { name: "Steps" }).getByRole("listitem");
  await expect(steps).toHaveText([/Source/, /Review/, /Save/]);
  await expect(steps.nth(1)).toHaveAttribute("aria-current", "step");

  const original = review.getByRole("region", { name: "Original email" });
  await expect(original).toContainText("Source");
  await expect(original).toContainText("The depot transformer upgrade is to be sequenced after the winter peak review.");
  await expect(original).toContainText("Source remains linked to the saved record");
  // The mail connector gives no web address, so there is no link to Outlook.
  await expect(original.getByRole("link", { name: "Open in Outlook" })).toHaveCount(0);

  const form = review.getByRole("region", { name: "Review record" });
  await expect(form.getByLabel("Title (Required)")).toHaveValue("Letter on depot connection staging");
  await expect(form.getByRole("group", { name: "People and role context" })).toBeVisible();
  await expect(form.getByRole("checkbox", { name: "letter-depot-connection-staging.txt" })).toBeChecked();
  await expect(form).toContainText("Not saved: a link to a file kept elsewhere");
  // The two cards stand side by side on a wide screen.
  expect((await form.boundingBox())!.x).toBeGreaterThan((await original.boundingBox())!.x);

  const bar = review.getByTestId("capture-action-bar");
  await expect(bar).toContainText("Nothing is saved until you confirm");
  await expect(bar.getByRole("button")).toHaveText(["Review source", "Discard", "Confirm and save"]);
  await expect(review).not.toContainText(/AI suggestion|AI-generated|follow-up/i);
  await expect(review).not.toContainText(/\bscope\b/i);
});

test("TS-19 the original is shown as plain text, never as HTML, and a given Outlook address is offered", async ({ page }) => {
  await page.route("**/api/v1/capture/items/*/source", (route) => route.fulfill({
    json: { outcome: "opened", subject: "Letter", from: "Sender", bodyText: "<b>bold</b><img src=x>", openInOutlookUrl: "https://outlook.office.com/mail/x", attachments: [] },
  }));
  await openSaved(page, LETTER);

  const original = page.getByRole("region", { name: "Original email" });
  await expect(original).toContainText("<b>bold</b><img src=x>");
  await expect(original.locator("b, img")).toHaveCount(0);
  await expect(original.getByRole("link", { name: "Open in Outlook" })).toHaveAttribute("href", "https://outlook.office.com/mail/x");
});

test("TS-19 an original that cannot be opened says so and the review still works", async ({ page }) => {
  await page.route("**/api/v1/capture/items/*/source", (route) => route.fulfill({ json: { outcome: "unavailable" } }));
  await openSaved(page, LETTER);

  await expect(page.getByText("The original can't be opened right now. Try again later. You can still review and confirm.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Confirm and save" })).toBeEnabled();
});

test("TS-07 an unknown address offers Add person only to a role that may add people", async ({ page }) => {
  await openSaved(page, UNKNOWN_SENDER);
  const people = page.getByRole("region", { name: "Review record" });
  await expect(people).toContainText("Not a known stakeholder");
  const sender = people.getByRole("listitem").filter({ hasText: "gov-006@gov-sim.example" });
  await expect(sender.getByRole("button", { name: "Add person" })).toBeVisible();
  // The local start has no staff list, but the user's own address is never offered to be added as a person.
  const own = people.getByRole("listitem").filter({ hasText: "@evo-sim.example" });
  await expect(own).toHaveCount(1);
  await expect(own.getByRole("button", { name: "Add person" })).toHaveCount(0);
  await expect(page.getByText("No known stakeholder", { exact: true }).first()).toBeVisible();

  await page.route("**/api/v1/me/access", (route) => route.fulfill({ json: { roles: [], actions: { business: ["view"] } } }));
  await page.reload();
  await expect(page.getByRole("region", { name: "Review record" })).toContainText("Not a known stakeholder");
  await expect(page.getByRole("button", { name: /^Add person/ })).toHaveCount(0);
});

/** On a marked item dismissing leads: "Discard" stands first and is the one primary button (contract section 3). */
async function expectDiscardLeads(page: Page): Promise<void> {
  const buttons = page.getByTestId("capture-action-bar").getByRole("button");
  await expect(buttons).toHaveText(["Discard", "Review source", "Confirm and save"]);
  await expect(buttons.first()).toHaveAttribute("data-button", "primary");
  await expect(buttons.last()).toHaveAttribute("data-button", "secondary");
}

test("CAP-16 an automatic reply is marked and dismissing it leads", async ({ page }) => {
  await openSaved(page, "CAP-C05-automatic-reply");

  await expect(page.getByTestId("capture-review")).toContainText("Automatic reply");
  await expectDiscardLeads(page);
});

test("CAP-16 an email with no known stakeholder is marked and dismissing it leads", async ({ page }) => {
  await openSaved(page, "CAP-C06-non-stakeholder-email");

  await expect(page.getByTestId("capture-review")).toContainText("No known stakeholder");
  await expectDiscardLeads(page);
});

test("CAP-17 a cancelled meeting is marked and dismissing it leads", async ({ page }) => {
  await page.route("**/api/v1/capture/items/*/review", async (route) => {
    const reply = await route.fetch();
    const review = await reply.json() as { marks: string[] };
    await route.fulfill({ response: reply, json: { ...review, marks: [...review.marks, "meeting_cancelled"] } });
  });
  await openSaved(page, LETTER);

  await expect(page.getByTestId("capture-review")).toContainText("Meeting cancelled");
  await expectDiscardLeads(page);
});

test("FR-017 an email that has left the mailbox offers no confirm and does not speak of confirming", async ({ page }) => {
  await page.route("**/api/v1/capture/items/*/source", (route) => route.fulfill({ json: { outcome: "source_gone" } }));
  await openSaved(page, LETTER);

  const bar = page.getByTestId("capture-action-bar");
  await expect(bar.getByRole("button")).toHaveText(["Review source", "Discard"]);
  await expect(bar).not.toContainText("Nothing is saved until you confirm");
});

test("T003 a meeting's original is not opened while matching is off for the user", async ({ page }) => {
  await signInAsSeeded(page, userOf("CAP-C35-se-lead-inbox-at-T"));
  await moveTo(page, "/capture-inbox");
  await page.getByRole("option").filter({ hasText: "Regulatory timetable review" }).click();

  const words = matchingSwitchedOn
    ? "Calendar matching is off, so the original meeting is not opened. You can still review and confirm."
    : "Calendar matching is not switched on yet, so the original meeting is not opened. You can still review and confirm.";
  await expect(page.getByRole("region", { name: "Original meeting" })).toContainText(words);
  await expect(page.getByTestId("capture-review").getByText(/^Meeting · \d{1,2} (Nov|Dec) 2026/)).toBeVisible();
});

test("below 1024 px the review is a full page with a back link", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInAsSeeded(page, userOf("CAP-C35-se-lead-inbox-at-T"));
  await moveTo(page, "/capture-inbox");
  await expect(page.getByRole("option")).toHaveCount(5);
  await expect(page.getByTestId("capture-review")).toHaveCount(0);

  await page.getByRole("option").first().click();
  await expect(page.getByTestId("capture-review")).toBeVisible();
  await expect(page.getByRole("listbox")).toHaveCount(0);
  await page.getByRole("link", { name: "Back to the capture inbox" }).click();
  await expect(page.getByRole("option")).toHaveCount(5);
});
