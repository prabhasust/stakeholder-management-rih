// F-035 T058 (TS-22 picker part, TS-23 picker keyboard part; FR-015, FR-016, FR-025, NFR-002, Story 3 sc. 1, 2, 3, 6): the colleague picker
// in the started web app, opened from "Mention a colleague" on a record's header.
// - The picker is a combobox with removable chips and offers no free-text box: what is typed only searches the list.
// - Colleagues are found by typing part of a name; no match says so (M-11); the 11th choice is refused with M-09.
// - It works by keyboard (Down, Enter, Escape), and Escape returns focus to "Mention a colleague".
// - "Sent to ..." and "The mention can't be sent to <name>." show, with no reason (M-10).
// - When the save fails the picker keeps the colleagues chosen and says why; nothing is shown as sent.
// Needs the internal-people sync (`npm run test:e2e:activity` sets it), which writes the colleagues the picker lists.
import { expect, test, type Page } from "@playwright/test";
import { untilReadable } from "./activity-support";
import { moveTo, readerOf, seedRows, setRecordsFault, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });
// Only the fault is cleared. A records reset would also remove the colleagues the internal-people sync wrote at start-up,
// which this picker lists, and a mention is kept once per colleague and day, so a repeat send changes nothing.
test.afterEach(async ({ request }) => { await setRecordsFault(request, "none"); });

/** An organisation and a user who may open it, from the seed and F-006's access key (never typed here). */
function anOrganisationAndReader(): { user: string; id: string } {
  for (const row of seedRows("accounts")) {
    const id = String(row.accountid);
    const user = readerOf(id);
    if (user !== undefined) return { user, id };
  }
  throw new Error("No seeded organisation has a reader.");
}

const mentionButton = (page: Page) => page.getByRole("button", { name: "Mention a colleague" });
const picker = (page: Page) => page.getByTestId("mention-dialog");
const search = (page: Page) => picker(page).getByRole("combobox");
const options = (page: Page) => picker(page).getByRole("option");

async function openPicker(page: Page): Promise<void> {
  const { user, id } = anOrganisationAndReader();
  await signInAsSeeded(page, user);
  await moveTo(page, `/stakeholders/organisations/${id}`);
  // The spec before this one ends on a records fault, and the connector may still be backing off when this page first reads.
  await untilReadable(page, mentionButton(page));
  await mentionButton(page).click();
  await expect(picker(page)).toBeVisible();
}

/** Types a search and chooses the first colleague offered who is not chosen yet; false when the search offers none. */
async function chooseFirst(page: Page, text: string): Promise<boolean> {
  await search(page).fill(text);
  try { await expect(options(page).first()).toBeVisible({ timeout: 5_000 }); } catch { return false; }
  await options(page).first().click();
  return true;
}

test("fr_015 the picker is a combobox, offers no free-text box, and a chosen colleague is a chip that can be removed", async ({ page }) => {
  await openPicker(page);
  await expect(search(page)).toHaveAttribute("aria-expanded", "false");
  // The one input is the search box of the combobox: nothing else takes text, so no message can be written.
  await expect(picker(page).locator("input, textarea")).toHaveCount(1);
  expect(await chooseFirst(page, "an")).toBe(true);
  const chips = picker(page).getByTestId("colleague-chips").getByRole("listitem");
  await expect(chips).toHaveCount(1);
  await picker(page).getByRole("button", { name: /^Remove / }).click();
  await expect(picker(page).getByTestId("colleague-chips")).toHaveCount(0);
});

test("fr_015 a search that matches nobody says so", async ({ page }) => {
  await openPicker(page);
  await search(page).fill("zzqzzq");
  await expect(picker(page).getByTestId("colleague-no-match")).toHaveText("No colleague matches that name.");
});

test("fr_015 the 11th colleague is refused with the words of M-09", async ({ page }) => {
  await openPicker(page);
  let chosen = 0;
  for (const text of ["sy", "an", "er","on", "ar", "el", "in", "ra", "ma", "ch", "li", "se", "ke", "ni", "to", "ha"]) {
    if (chosen === 10) break;
    while (chosen < 10 && await chooseFirst(page, text)) chosen += 1;
  }
  test.skip(chosen < 10, "The synthetic pack has fewer than ten colleagues these searches find.");
  await expect(picker(page).getByTestId("colleague-chips").getByRole("listitem")).toHaveCount(10);
  // Send stays possible with ten; an 11th choice is the one refused.
  expect(await chooseFirst(page, "an") || await chooseFirst(page, "er") || await chooseFirst(page, "on")).toBe(true);
  await expect(picker(page).getByTestId("colleague-too-many")).toHaveText("Choose from 1 to 10 colleagues.");
  await expect(picker(page).getByTestId("colleague-chips").getByRole("listitem")).toHaveCount(10);
});

test("fr_015 by keyboard: type, Down, Enter chooses; Escape closes and focus returns to Mention a colleague", async ({ page }) => {
  await openPicker(page);
  await search(page).focus();
  await page.keyboard.type("an");
  await expect(options(page).first()).toBeVisible({ timeout: 10_000 });
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(picker(page).getByTestId("colleague-chips").getByRole("listitem")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(picker(page)).toHaveCount(0);
  await expect(mentionButton(page)).toBeFocused();
});

test("fr_016 Send shows who the mention reached and who it did not, with no reason", async ({ page }) => {
  await openPicker(page);
  expect(await chooseFirst(page, "an")).toBe(true);
  await picker(page).getByRole("button", { name: "Send" }).click();
  const result = picker(page).getByTestId("mention-result");
  await expect(result).toBeVisible({ timeout: 20_000 });
  await expect(result).toHaveText(/Sent to .+\.|The mention can't be sent to .+\./);
  // No reason is ever given for a colleague who was not reached.
  await expect(result).not.toContainText(/because|access|permission|cleared|scope/i);
  await picker(page).getByRole("button", { name: "Close" }).click();
  await expect(picker(page)).toHaveCount(0);
});

test("fr_025 when the save fails the picker keeps the chosen colleagues and says why; nothing is shown as sent", async ({ page, request }) => {
  await openPicker(page);
  expect(await chooseFirst(page, "an")).toBe(true);
  await setRecordsFault(request, "down");
  await picker(page).getByRole("button", { name: "Send" }).click();
  await expect(picker(page).getByTestId("mention-problem")).toBeVisible({ timeout: 20_000 });
  await expect(picker(page).getByTestId("mention-result")).toHaveCount(0);
  await expect(picker(page).getByTestId("colleague-chips").getByRole("listitem")).toHaveCount(1);
  await expect(picker(page).getByRole("button", { name: "Send" })).toBeEnabled();
});
