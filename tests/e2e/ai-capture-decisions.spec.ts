// F-020 T043 (TS T-DEC-01, T-DEC-02; FR-010, FR-009, FR-011, NFR-UX-04): what a person does with each AI value. Written before
// the controls (tests first); it fails until T045.
//   - each value can be accepted, edited or rejected, its mark becomes "Accepted", "Edited" or "Rejected", and the person
//     can change their mind until they confirm or dismiss
//   - "Accept all suggestions" accepts every shown value except draft commitments, and accepts no sentiment for a user who
//     has none shown (U4)
//   - confirm is refused in words, naming each value still waiting, and a proposal on screen can be confirmed end to end
// The user, the item and the expected values come from the answer key (tests/e2e/ai-capture-support.ts), never typed here.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { aiTestUsers, loadAiCaptureInput } from "../../data/synthetic/ai-capture-cases";
import { resetRecords, webMode } from "./framework-support";
import { SHOWCASE_CASE, everyFieldSuggest, expectedFor, itemOwnedBy, openReviewAs, showcaseUser } from "./ai-capture-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(async ({ request }) => {
  await resetRecords(request);
  await everyFieldSuggest(request);
});

/** The proposal arrives after the review is shown, so each wait is longer than F-018's. */
const PROPOSAL_WAIT = { timeout: 20_000 };

/** Opens the showcase email as a user and waits for the suggested record. */
async function openSuggested(page: Page, hubUserId: string, caseId = SHOWCASE_CASE): Promise<Locator> {
  await openReviewAs(page, hubUserId, itemOwnedBy(caseId, hubUserId));
  const card = page.getByRole("region", { name: "Review suggested record" });
  await expect(card).toBeVisible(PROPOSAL_WAIT);
  return card;
}

/** The rows of one kind of value, found by the words the screen puts before it ("Summary: ", "Topic: " and so on). */
const rowsOf = (card: Locator, kind: string): Locator => card.getByTestId("ai-value").filter({ hasText: new RegExp(`^${kind}:`) });

/** F-018's confirm rule: one of our own people must be on the interaction, with a role (as capture-review-edit.spec.ts does). */
async function addOwnPerson(card: Locator): Promise<void> {
  await card.getByLabel("Add someone").fill("Synth Internal");
  await card.getByRole("button", { name: "Search", exact: true }).click();
  await card.getByRole("button", { name: /^Add Synth Internal/ }).first().click();
  await card.getByLabel(/^Role for Synth Internal/).selectOption({ label: "Distributor" });
}

const markOf =(row: Locator): Locator => row.getByTestId("ai-mark");

test("T-DEC-01 a summary can be accepted, edited and rejected, and each choice can be changed", async ({ page }) => {
  const card = await openSuggested(page, showcaseUser());
  const summary = rowsOf(card, "Summary").first();
  await expect(summary.getByTestId("ai-label")).toHaveText("AI suggested");

  await summary.getByRole("button", { name: /^Accept/ }).click();
  await expect(markOf(summary)).toHaveText("Accepted");
  // The mark replaces the words "AI suggested" rather than sitting beside them.
  await expect(summary.getByTestId("ai-label")).toHaveCount(0);

  await summary.getByRole("button", { name: /^Edit/ }).click();
  await summary.getByRole("textbox", { name: /^Edit/ }).fill("My own wording of the summary.");
  await summary.getByRole("button", { name: "Save edit" }).click();
  await expect(markOf(summary)).toHaveText("Edited");
  await expect(card.getByLabel("Summary", { exact: true })).toHaveValue("My own wording of the summary.");

  await summary.getByRole("button", { name: /^Reject/ }).click();
  await expect(markOf(summary)).toHaveText("Rejected");

  // Changed their mind again: accepting after a rejection is allowed until confirm or dismiss.
  await summary.getByRole("button", { name: /^Accept/ }).click();
  await expect(markOf(summary)).toHaveText("Accepted");
});

test("T-DEC-01 every kind of value can be accepted or rejected, and a role can be edited", async ({ page }) => {
  const card = await openSuggested(page, showcaseUser());
  const values = card.getByTestId("ai-value");
  const decidable = values.filter({ hasNotText: /^Draft commitment:/ });
  const count = await decidable.count();
  expect(count).toBeGreaterThan(1);

  // Alternate accept and reject, so both marks are seen on every kind that is shown.
  for (let at = 0; at < count; at += 1) {
    const row = decidable.nth(at);
    const accept = at % 2 === 0;
    await row.getByRole("button", { name: accept ? /^Accept/ : /^Reject/ }).click();
    await expect(markOf(row)).toHaveText(accept ? "Accepted" : "Rejected");
  }

  // A role is edited by choosing another role for the same person.
  const role = rowsOf(card, "Role").first();
  await role.getByRole("button", { name: /^Edit/ }).click();
  const choice = role.getByRole("combobox", { name: /^Edit/ });
  const current = await choice.inputValue();
  const other = (await choice.locator("option").evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value)))
    .find((value) => value !== "" && value !== current);
  expect(other).toBeDefined();
  await choice.selectOption(other!);
  await role.getByRole("button", { name: "Save edit" }).click();
  await expect(markOf(role)).toHaveText("Edited");
});

test("T-DEC-01 a draft commitment can be rejected and marked, and cannot be accepted as drafted", async ({ page }) => {
  const card = await openSuggested(page, showcaseUser());
  const drafts = rowsOf(card, "Draft commitment");
  expect(await drafts.count()).toBeGreaterThan(0);
  const draft = drafts.first();
  // A draft with no date or owner can never be accepted unchanged (AC-03); its own controls come with T054.
  await expect(draft.getByRole("button", { name: /^Accept/ })).toHaveCount(0);
  await draft.getByRole("button", { name: /^Reject/ }).click();
  await expect(markOf(draft)).toHaveText("Rejected");
});

test("T-DEC-02 Accept all suggestions accepts every value except draft commitments", async ({ page }) => {
  const user = showcaseUser();
  const card = await openSuggested(page, user);
  await card.getByRole("button", { name: "Accept all suggestions" }).click();

  const shown = expectedFor(SHOWCASE_CASE, user).expectedProposal;
  const drafts = shown.filter((value) => value.field === "deadlines").length;
  await expect(card.getByTestId("ai-mark").filter({ hasText: "Accepted" })).toHaveCount(shown.length - drafts);
  // Each draft still waits for its own decision.
  await expect(rowsOf(card, "Draft commitment").getByTestId("ai-label")).toHaveCount(drafts);
});

test("T-DEC-02 for a user with no sentiment shown, Accept all suggestions accepts no sentiment", async ({ page }) => {
  // The key lists what U4 is shown for the showcase email, but the email is U1's item and U4 cannot open it (404). So the
  // screen is given the reply the key says U4 gets: U1's own reply without its sentiment value (the hub never sends one
  // to a user without the column profile, FR-022).
  const keyForU4 = expectedFor(SHOWCASE_CASE, aiTestUsers(loadAiCaptureInput()).U4);
  expect(keyForU4.expectedProposal.some((value) => value.field === "sentiment")).toBe(false);
  await page.route("**/api/v1/capture/items/*/proposal", async (route) => {
    const reply = await route.fetch();
    const view = (await reply.json()) as { values: Array<{ field: string }> };
    await route.fulfill({ response: reply, json: { ...view, values: view.values.filter((value) => value.field !== "sentiment") } });
  });
  const sent: string[] = [];
  await page.route("**/api/v1/capture/items/*/confirm", async (route) => {
    sent.push(route.request().postData() ?? "");
    await route.abort();
  });
  const card = await openSuggested(page, showcaseUser());
  await expect(rowsOf(card, "Sentiment")).toHaveCount(0);

  await card.getByRole("button", { name: "Accept all suggestions" }).click();
  await expect(card.getByTestId("ai-mark").first()).toHaveText("Accepted");
  await expect(rowsOf(card, "Sentiment")).toHaveCount(0);
  await expect(card).not.toContainText(/sentiment/i);

  // What is sent says nothing of sentiment either.
  await page.getByLabel("Sensitivity (Required)").selectOption("general");
  for (const draft of await rowsOf(card, "Draft commitment").all()) await draft.getByRole("button", { name: /^Reject/ }).click();
  await addOwnPerson(card);
  await page.getByRole("button", { name: "Confirm and save" }).click();
  await expect.poll(() => sent.length).toBeGreaterThan(0);
  expect(JSON.parse(sent[0]).ai).toBeDefined();
  expect(JSON.parse(sent[0]).ai).not.toHaveProperty("sentiment");
});

test("T-DEC-01 confirm is refused in words that name each value waiting, and works once every value is decided", async ({ page }) => {
  const user = showcaseUser();
  const card = await openSuggested(page, user);
  await page.getByLabel("Sensitivity (Required)").selectOption("general");
  const confirm = page.getByRole("button", { name: "Confirm and save" });

  // Nothing decided: the words name the values, and the first waiting value gets the focus.
  await confirm.click();
  const problem = page.getByRole("alert").filter({ hasText: "Decide on each AI suggestion before saving" });
  await expect(problem).toBeVisible();
  await expect(problem).toContainText("summary");
  await expect(rowsOf(card, "Summary").first().getByRole("button", { name: /^Accept/ })).toBeFocused();

  // Accept all, then the drafts one by one (their own controls are T054): now it can be confirmed.
  await card.getByRole("button", { name: "Accept all suggestions" }).click();
  await confirm.click();
  await expect(problem).toBeVisible();
  // Only the drafts wait now, and the words name the first of them.
  const drafts = rowsOf(card, "Draft commitment");
  const firstDraftWords = await drafts.first().getByTestId("ai-words").innerText();
  await expect(problem).toContainText(firstDraftWords.split(" · ")[0]);

  for (const draft of await drafts.all()) await draft.getByRole("button", { name: /^Reject/ }).click();
  await addOwnPerson(card);
  await confirm.click();
  await expect(page.getByText("Saved as an interaction.")).toBeVisible(PROPOSAL_WAIT);
});
