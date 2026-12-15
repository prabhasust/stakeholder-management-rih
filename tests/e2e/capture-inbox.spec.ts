// F-018 T047 (TS-18; FR-013, FR-031, FR-040): the capture inbox and the places that lead to it. The S&E lead's seeded
// inbox (CAP-C35) holds five items; the engager of CAP-C01 starts with none.
import { expect, test } from "@playwright/test";
import { singleRoleUser } from "../helpers/shell-users";
import { captureCase } from "../support/capture-answer-key";
import { matchingSwitchedOn, offerNoMeetings, userOf } from "./capture-support";
import { moveTo, resetRecords, signInAsSeeded, webMode } from "./framework-support";
import { signInToShell } from "./support";
import { openInteractionsTab } from "./timeline-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(async ({ request }) => resetRecords(request));

const SE_LEAD = () => userOf("CAP-C35-se-lead-inbox-at-T");
const ENGAGER = () => userOf("CAP-C01-letter-from-known-stakeholder");

test("TS-18 the list shows the user's own items, with the review of the selected one beside it", async ({ page }) => {
  await signInAsSeeded(page, SE_LEAD());
  await moveTo(page, "/capture-inbox");

  const list = page.getByRole("listbox", { name: "Items to confirm" });
  await expect(list.getByRole("option")).toHaveCount(5);
  for (const title of ["Quarterly coordination with the planning office", "Briefing request for the planning review", "Regulatory timetable review"]) {
    await expect(list.getByRole("option").filter({ hasText: title })).toHaveCount(1);
  }
  await expect(list.getByRole("option").first()).toContainText(/\d{1,2} (Nov|Dec) 2026/);

  // The first item is selected and its review is to the right of the list.
  await expect(list.getByRole("option").first()).toHaveAttribute("aria-selected", "true");
  const review = page.getByTestId("capture-review");
  await expect(review).toBeVisible();
  expect((await review.boundingBox())!.x).toBeGreaterThan((await list.boundingBox())!.x);
  await expect(page.getByTestId("page-area")).not.toContainText(/\bscope\b/i);

  // The keyboard moves in the list, and Enter opens.
  await list.getByRole("option").first().focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(list.getByRole("option").nth(1)).toHaveAttribute("aria-selected", "true");
});

test("TS-18 the header and Home show the count and lead to the inbox", async ({ page }) => {
  await signInAsSeeded(page, SE_LEAD());

  await expect(page.getByTestId("header-place-capture-inbox").getByRole("link")).toHaveText("Capture inbox 5");
  const card = page.getByRole("region", { name: "To confirm" });
  // Since 15 Dec 2026 (owner) the card lists the first waiting items under the count, like the other Home rows.
  await expect(card).toContainText("5 items · Showing 2");
  await expect(card.locator("a[href^='/capture-inbox/']")).toHaveCount(2);
  await card.getByRole("link", { name: "Open capture inbox" }).click();
  await expect(page.getByTestId("page-title")).toHaveText("Capture inbox");
});

// The count takes room in the header: on a laptop it must not push the bar onto a second line (F-010 FR-002).
for (const width of [1280, 1366]) {
  test(`TS-18 the header stays on one line with the count at ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await signInAsSeeded(page, SE_LEAD());
    await moveTo(page, "/framework/records/issue");
    await expect(page.getByTestId("header-place-capture-inbox").getByRole("link")).toBeVisible();

    const breadcrumb = page.locator(".shell-header .breadcrumb");
    const name = (await breadcrumb.boundingBox())!;
    const menu = (await page.locator(".shell-header .user-menu > button").boundingBox())!;
    expect(Math.abs(name.y + name.height / 2 - (menu.y + menu.height / 2))).toBeLessThan(8);
    expect(await breadcrumb.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
  });
}

test("TS-18 an empty inbox says what to do, and the header shows no count", async ({ page }) => {
  await offerNoMeetings(page);
  await signInAsSeeded(page, ENGAGER());
  await moveTo(page, "/capture-inbox");

  const words = matchingSwitchedOn ? "Nothing to confirm. Add notes, or wait for calendar matching." : "Nothing to confirm. Add notes to start.";
  await expect(page.getByText(words)).toBeVisible();
  await expect(page.getByTestId("header-place-capture-inbox")).toBeEmpty();
});

test("TS-18 the timeline's place says saving from Outlook is not switched on and opens the inbox", async ({ page }) => {
  const person = captureCase("CAP-C01-letter-from-known-stakeholder").users[0] as unknown as { matchedPeople: Array<{ personId: string }> };
  await signInAsSeeded(page, ENGAGER());
  await moveTo(page, `/stakeholders/people/${person.matchedPeople[0].personId}`);
  await openInteractionsTab(page);

  await page.getByRole("button", { name: "Save an email from Outlook" }).click();
  const dialog = page.getByRole("dialog", { name: "Save an email from Outlook" });
  await expect(dialog).toContainText("Saving from Outlook is not switched on yet.");
  await dialog.getByRole("button", { name: "Open capture inbox" }).click();
  await expect(page.getByTestId("page-title")).toHaveText("Capture inbox");
});

test("TS-18 an Executive has no capture menu item, count or card line", async ({ page }) => {
  await signInToShell(page, singleRoleUser("executive"));
  await expect(page.getByTestId("nav-item-capture-inbox")).toHaveCount(0);
  await expect(page.getByTestId("header-place-capture-inbox")).toBeEmpty();
  await expect(page.getByRole("region", { name: "To confirm" })).not.toContainText("to confirm in");
  await expect(page.getByRole("link", { name: "Open capture inbox" })).toHaveCount(0);
});
