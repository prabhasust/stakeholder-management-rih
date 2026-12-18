// F-020 T053 (TS T-DRF-01 screen part; FR-019, FR-020, FR-032, NFR-UX-04; UI contract AIC-02 and AIC-05): what a person sees and can do
// with a draft commitment. Written before the callout (tests first); it fails until T054.
//   - each draft appears in an attention callout, every part the AI proposed marked "AI suggested"
//   - a draft with no due date says it needs one; a draft with no owner says it needs one
//   - "Accept" is absent until the person has set the due date and the owner; then it records the commitment, the mark says so, and
//     what is sent at confirm carries the commitment the person completed
// The user, the item and the drafts come from the answer key, never typed here. Screen part only: the hub's checks are T048 and T049.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { aiKey } from "../support/ai-capture-pack";
import { resetRecords, webMode } from "./framework-support";
import { SHOWCASE_CASE, everyFieldSuggest, itemOwnedBy, openReviewAs, showcaseUser } from "./ai-capture-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(async ({ request }) => {
  await resetRecords(request);
  await everyFieldSuggest(request);
});

const PROPOSAL_WAIT = { timeout: 20_000 };

/** The key's commitments for the showcase email: the hard one has a date, the soft one has none, and neither has an owner. */
const keyDrafts = () => aiKey().cases.find((entry) => entry.caseId === SHOWCASE_CASE)!.groundTruth.commitments;

async function openSuggested(page: Page): Promise<Locator> {
  const user = showcaseUser();
  await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
  const card = page.getByRole("region", { name: "Review suggested record" });
  await expect(card).toBeVisible(PROPOSAL_WAIT);
  return card;
}

/** The row of one draft, found by its title. */
const draftRow = (card: Locator, title: string): Locator =>
  card.getByTestId("ai-value").filter({ hasText: /^Draft commitment:/ }).filter({ hasText: title });

/** Chooses the first person in the owner picker who has a hub account. */
async function chooseOwner(page: Page, row: Locator): Promise<void> {
  await row.getByRole("button", { name: /^Choose owner/ }).click();
  const picker = page.getByTestId("owner-picker");
  await picker.getByRole("option").filter({ hasNotText: "no hub account" }).first().click();
  await picker.getByRole("button", { name: "Save", exact: true }).click();
  await expect(picker).toHaveCount(0);
}

test("T-DRF-01 each draft is in an attention callout, with every proposed part marked AI suggested", async ({ page }) => {
  const card = await openSuggested(page);
  for (const draft of keyDrafts()) {
    const row = draftRow(card, draft.title);
    await expect(row).toHaveCount(1);
    const callout = row.getByRole("note");
    await expect(callout).toBeVisible();
    // Title, made by and status are always proposed; the due date only when the AI found one; no owner is proposed in this pack.
    const proposedParts = 3 + (draft.dueDate === null ? 0 : 1) + (draft.ownerPersonId === null ? 0 : 1);
    await expect(callout.getByTestId("ai-part-label")).toHaveCount(proposedParts);
    await expect(callout.getByTestId("ai-part-label").first()).toHaveText("AI suggested");
    await expect(callout).toContainText(draft.title);
  }
});

test("T-DRF-01 a draft with no due date says it needs one, and so does a draft with no owner", async ({ page }) => {
  const card = await openSuggested(page);
  const [dated] = keyDrafts().filter((draft) => draft.dueDate !== null);
  const [undated] = keyDrafts().filter((draft) => draft.dueDate === null);
  const soft = draftRow(card, undated.title).getByRole("note");
  await expect(soft).toContainText("Needs a due date");
  await expect(soft).toContainText("Needs an owner");
  // The hard draft has its date from the AI, so it asks only for the owner.
  const hard = draftRow(card, dated.title).getByRole("note");
  await expect(hard).not.toContainText("Needs a due date");
  await expect(hard).toContainText("Needs an owner");
  await expect(hard).toContainText("Add a due date and an owner to accept this commitment");
});

test("T-DRF-01 Accept is absent until the due date and the owner are set, then it records the commitment", async ({ page }) => {
  const card = await openSuggested(page);
  const [undated] = keyDrafts().filter((draft) => draft.dueDate === null);
  const row = draftRow(card, undated.title);
  const accept = row.getByRole("button", { name: /^Accept/ });
  await expect(accept).toHaveCount(0);

  await row.getByLabel("Due date").fill("2027-01-29");
  await expect(accept, "the date alone is not enough").toHaveCount(0);
  await chooseOwner(page, row);
  await expect(row.getByRole("note")).not.toContainText("Needs an owner");
  await expect(accept).toBeEnabled();

  await accept.click();
  // The commitment differs from the AI's draft (it has a date and an owner the AI did not), so the mark says it was edited.
  await expect(row.getByTestId("ai-mark")).toHaveText("Edited");
  // Rejecting is always possible, with nothing set.
  await row.getByRole("button", { name: /^Reject/ }).click();
  await expect(row.getByTestId("ai-mark")).toHaveText("Rejected");
});

test("T-DRF-01 the commitment the person completed is what confirm sends", async ({ page }) => {
  const sent: string[] = [];
  await page.route("**/api/v1/capture/items/*/confirm", async (route) => {
    sent.push(route.request().postData() ?? "");
    await route.abort();
  });
  const card = await openSuggested(page);
  const [undated] = keyDrafts().filter((draft) => draft.dueDate === null);
  const [dated] = keyDrafts().filter((draft) => draft.dueDate !== null);
  const row = draftRow(card, undated.title);
  await row.getByLabel("Due date").fill("2027-01-29");
  await chooseOwner(page, row);
  await row.getByRole("button", { name: /^Accept/ }).click();
  await draftRow(card, dated.title).getByRole("button", { name: /^Reject/ }).click();

  await card.getByRole("button", { name: "Accept all suggestions" }).click();
  await page.getByLabel("Sensitivity (Required)").selectOption("general");
  await card.getByLabel("Add someone").fill("Synth Internal");
  await card.getByRole("button", { name: "Search", exact: true }).click();
  await card.getByRole("button", { name: /^Add Synth Internal/ }).first().click();
  await card.getByLabel(/^Role for Synth Internal/).selectOption({ label: "Distributor" });
  await page.getByRole("button", { name: "Confirm and save" }).click();

  await expect.poll(() => sent.length).toBeGreaterThan(0);
  const { ai } = JSON.parse(sent[0]) as { ai: { outcomes: Array<{ valueState: string }>; commitments?: Array<Record<string, string>> } };
  expect(ai.commitments, "one commitment, for the draft that was completed").toHaveLength(1);
  expect(ai.commitments![0]).toMatchObject({ title: undated.title, madeBy: undated.madeBy, dueDate: "2027-01-29", status: "open" });
  expect(ai.commitments![0].owner).toMatch(/^[0-9a-f-]{36}$/);
  expect(ai.outcomes.filter((outcome) => outcome.valueState === "edited"), "the completed draft is edited").toHaveLength(1);
  expect(ai.outcomes.filter((outcome) => outcome.valueState === "rejected"), "the other draft is rejected").toHaveLength(1);
});
