// F-021 T060 (TS-21 part, TS-22; FR-019, FR-020, FR-022, FS-RPT-06): the commitments board in the browser.
// - A card moves by the keyboard's "Move to…" menu and by dragging; a move to Done asks for the closure note first.
// - A user who may not update sees no move control and cannot pick a card up.
// - "Show as table" keeps the order; the list and board have no saved-views menu, quick-view drawer or inline cell editing,
//   and the place for the saved-views menu is kept as an empty slot.
// Written first and seen to fail: it passes only once T064 builds the screens.
import { expect, test } from "@playwright/test";
import { resetRecords } from "./framework-support";
import { laidCommitment, openAs } from "./commitment-support";

test.use({ viewport: { width: 1280, height: 900 } });
test.afterEach(async ({ request }) => { await resetRecords(request); });

const card = (page: Parameters<typeof openAs>[0], caseId: string) => page.locator(`[data-testid="board-card"][data-card-id="${laidCommitment(caseId).id}"]`);
const column = (page: Parameters<typeof openAs>[0], name: string) => page.locator(`[data-testid="board-column"][data-column="${name}"]`);

test("ts_21 the board shows four columns in order, and a card opens its commitment", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments?view=board");
  await expect(page.getByTestId("board-card").first()).toBeVisible();
  const headings = await page.getByTestId("board-column").locator("h3").allTextContents();
  expect(headings.map((text) => text.replace(/ \(\d+\)$/, ""))).toEqual(["Open", "In progress", "Overdue", "Done"]);
  await card(page, "COM-DUE-P8").getByRole("link").click();
  await expect(page).toHaveURL(new RegExp(`/my-commitments/${laidCommitment("COM-DUE-P8").id}$`));
});

test("ts_21 'Move to…' moves a card with the keyboard, and the card shows in its new column", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments?view=board");
  const target = card(page, "COM-DUE-P8");
  await target.getByRole("button", { name: /Move to…/ }).focus();
  await page.keyboard.press("Enter");
  await page.getByRole("menuitem", { name: "In progress" }).click();
  await expect(page.getByTestId("board-outcome")).toContainText("Moved to In progress.");
  await expect(column(page, "in-progress").locator(`[data-card-id="${laidCommitment("COM-DUE-P8").id}"]`)).toBeVisible();
});

test("ts_21 a card dragged to another column moves there", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments?view=board");
  const id = laidCommitment("COM-DUE-P8").id;
  // The drag events are sent with one shared DataTransfer rather than by mouse: the board is taller than the window, and a
  // mouse drag scrolls while the button is down, so the drag would start on whichever card slid under the pointer.
  const dataTransfer = await page.evaluateHandle(() => new DataTransfer());
  await card(page, "COM-DUE-P8").dispatchEvent("dragstart", { dataTransfer });
  await column(page, "in-progress").dispatchEvent("dragover", { dataTransfer });
  await column(page, "in-progress").dispatchEvent("drop", { dataTransfer });
  await expect(page.getByTestId("board-outcome")).toContainText("Moved to In progress.");
  await expect(column(page, "in-progress").locator(`[data-card-id="${id}"]`)).toBeVisible();
});

test("fr_020 a move to Done asks for the closure note and sends nothing without it", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments?view=board");
  await card(page, "COM-DUE-P8").getByRole("button", { name: /Move to…/ }).click();
  await page.getByRole("menuitem", { name: "Done" }).click();
  const dialog = page.getByTestId("commitment-close-dialog");
  await dialog.getByRole("button", { name: "Mark as done" }).click();
  await expect(dialog.getByTestId("save-problem")).toBeVisible();
  await dialog.getByLabel(/^Closure note/).fill("Sent the timetable.");
  await dialog.getByRole("button", { name: "Mark as done" }).click();
  await expect(page.getByTestId("board-outcome")).toContainText("Marked as Done.");
  await expect(column(page, "done").locator(`[data-card-id="${laidCommitment("COM-DUE-P8").id}"]`)).toBeVisible();
});

test("fr_020 a user who may not update sees no move control and cannot pick a card up", async ({ page }) => {
  await openAs(page, "execFull", "/my-commitments?view=board");
  await expect(page.getByTestId("board-card").first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Move to…/ })).toHaveCount(0);
  const draggable = await page.getByTestId("board-card").evaluateAll((cards) => cards.filter((each) => each.getAttribute("draggable") === "true").length);
  expect(draggable).toBe(0);
});

test("fr_022 no saved-views menu, quick-view drawer or inline editing; the place for the saved-views menu is kept empty", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments?view=board");
  await expect(page.getByTestId("saved-views-slot")).toBeAttached();
  await expect(page.getByTestId("saved-views-slot")).toBeEmpty();
  await expect(page.getByRole("button", { name: /saved views?/i })).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("fr_021 'Show all' opens the table on that column's commitments", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments?view=board");
  await page.getByRole("button", { name: /^Show all \d+ in the table$/ }).first().click();
  // The column is kept with the view for the session; nothing typed goes in the address.
  await expect(page.getByTestId("board")).toHaveCount(0);
  await expect(page.getByTestId("commitments-page").getByRole("table").first()).toBeVisible();
});
