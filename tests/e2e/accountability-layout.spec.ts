// F-026 T056 (FR-013, NFR-002; design/design-system.md): two defects the picture review found, kept fixed.
// - A board card's type word ("Commitment") stays on one line; at 1024 wide it broke into a letter a line.
// - The stakeholder search lines up with the owner, role and status pickers beside it; it sat higher by its own margin.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { accountabilityKey } from "../support/accountability-doors";
import { moveTo, resetRecords, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1024, height: 768 } });
test.afterEach(async ({ request }) => { await resetRecords(request); });

async function openAsEngager(page: Page, path: string): Promise<void> {
  await signInAsSeeded(page, accountabilityKey().pack.testers.engagerGeneral);
  await moveTo(page, path);
}

/** How many lines a piece of text takes on screen. */
async function linesOf(text: Locator): Promise<number> {
  return text.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
  });
}

test("fr_013 a board card's type word stays on one line, inside its card", async ({ page }) => {
  await openAsEngager(page, "/accountability?view=board");
  const cards = page.getByTestId("board-card");
  await expect(cards.first()).toBeVisible();
  for (const card of (await cards.all()).slice(0, 6)) {
    const chip = card.locator(".kind-chip");
    expect(await linesOf(chip)).toBe(1);
    const [chipBox, cardBox] = [await chip.boundingBox(), await card.boundingBox()];
    expect(chipBox!.x + chipBox!.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width);
  }
});

test("fr_013 a board card has one frame, the board's own", async ({ page }) => {
  await openAsEngager(page, "/accountability?view=board");
  await expect(page.getByTestId("board-card").first()).toBeVisible();
  await expect(page.getByTestId("board-card").locator(".theme-card")).toHaveCount(0);
});

test("fr_013 a board card's status pill is as wide as its word, not the card", async ({ page }) => {
  await openAsEngager(page, "/accountability?view=board");
  const card = page.getByTestId("board-card").first();
  await expect(card).toBeVisible();
  const [pillBox, cardBox] = [await card.getByTestId("status-pill").last().boundingBox(), await card.boundingBox()];
  expect(pillBox!.width).toBeLessThan(cardBox!.width / 2);
});

test("nfr_002 the filter labels line up", async ({ page }) => {
  await openAsEngager(page, "/accountability");
  const tops = await Promise.all(["Owner", "Stakeholder", "Role", "Status"].map(async (name) => {
    const box = await page.getByTestId("accountability-page").getByText(name, { exact: true }).first().boundingBox();
    return Math.round(box!.y);
  }));
  expect(new Set(tops).size, `label tops ${tops.join(", ")}`).toBe(1);
});
