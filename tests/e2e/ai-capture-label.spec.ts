// F-020 T038 (TS T-LBL-01, T-SRC-01 screen part; FR-007, FR-009, FR-032, FS-AIC-02, NFR-UX-04): what a person sees when
// the review of an email holds an AI proposal. Written before the screen (tests first); it fails until T039.
//   - every shown value has the AI icon and the words "AI suggested", never colour alone, and a screen reader reads them
//   - the page header reads "AI suggestion · Not saved" and the suggested record's card has the "AI-generated" chip
//   - the original highlights exactly the summary's spans; a span outside the text is ignored; the citation opens the original
// The expected values come from the answer key and the assistant seed (tests/e2e/ai-capture-support.ts).
import { expect, test } from "@playwright/test";
import { resetRecords, webMode } from "./framework-support";
import { SHOWCASE_CASE, everyFieldSuggest, expectedFor, itemOwnedBy, openReviewAs, scriptedSummary, showcaseUser } from "./ai-capture-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(async ({ request }) => {
  await resetRecords(request);
  await everyFieldSuggest(request);
});

/** The proposal arrives after the review is shown, so each wait is longer than F-018's. */
const PROPOSAL_WAIT = { timeout: 20_000 };

test("T-LBL-01 every shown value carries the AI icon and the words AI suggested", async ({ page }) => {
  const user = showcaseUser();
  await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
  const card = page.getByRole("region", { name: "Review suggested record" });
  await expect(card).toBeVisible(PROPOSAL_WAIT);

  const values = card.getByTestId("ai-value");
  await expect(values).toHaveCount(expectedFor(SHOWCASE_CASE, user).expectedProposal.length);
  for (const value of await values.all()) {
    const label = value.getByTestId("ai-label");
    await expect(label).toHaveText("AI suggested");
    await expect(label).toHaveClass(/chip-ai/);
    // The icon and the words are together, so the signal is never the colour alone.
    await expect(label.locator("svg")).toHaveCount(1);
    // A screen reader reads the words: neither the label nor anything around it is hidden from it.
    expect(await label.evaluate((element) => element.closest("[aria-hidden='true']") === null)).toBe(true);
  }
});

test("T-LBL-01 the header says AI suggestion, Not saved, and the card has the AI-generated chip", async ({ page }) => {
  const user = showcaseUser();
  await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
  const card = page.getByRole("region", { name: "Review suggested record" });
  await expect(card).toBeVisible(PROPOSAL_WAIT);

  await expect(page.getByTestId("capture-review").getByTestId("status-pill")).toHaveText("AI suggestion · Not saved");
  await expect(card.getByText("AI-generated", { exact: true })).toBeVisible();
});

test("T-SRC-01 the original highlights exactly the summary's spans, and the citation opens the original", async ({ page }) => {
  const user = showcaseUser();
  await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
  const original = page.getByRole("region", { name: "Original email" });
  await expect(page.getByRole("region", { name: "Review suggested record" })).toBeVisible(PROPOSAL_WAIT);

  const body = (await original.locator(".capture-body").textContent()) ?? "";
  const expectedHighlights = scriptedSummary(SHOWCASE_CASE).spans.map((span) => body.slice(span.start, span.end));
  expect(expectedHighlights.length).toBeGreaterThan(0);
  await expect(original.getByTestId("highlight")).toHaveText(expectedHighlights);

  await page.getByRole("button", { name: "Source: Original email" }).click();
  await expect(page.locator(".capture-original")).toBeFocused();
});

test("T-SRC-01 a span outside the original is ignored, and the text stays text", async ({ page }) => {
  const body = "Hello world, <b>this</b> is the body.";
  const proposal = {
    proposalState: "shown", requestId: "00000000-0000-4000-8000-000000000001", notKnownNames: [], mayCreateCommitments: true,
    values: [{
      valueId: "00000000-0000-4000-8000-0000000000a1", field: "summary", valueState: "ai_suggested", aiSuggested: true,
      value: { text: "A <i>short</i> summary.", spans: [{ start: 0, end: 5 }, { start: 500, end: 600 }, { start: 9, end: 3 }] },
    }],
  };
  await page.route("**/api/v1/capture/items/*/proposal", (route) => route.fulfill({ json: proposal }));
  await page.route("**/api/v1/capture/items/*/source", (route) => route.fulfill({
    json: { outcome: "opened", subject: "Letter", from: "Sender", bodyText: body, attachments: [] },
  }));
  const user = showcaseUser();
  await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));

  const original = page.getByRole("region", { name: "Original email" });
  await expect(original.getByTestId("highlight")).toHaveText(["Hello"], PROPOSAL_WAIT);
  await expect(original.locator(".capture-body")).toHaveText(body);
  // Values are text, never HTML (FR-029).
  await expect(page.getByRole("region", { name: "Review suggested record" }).getByText("A <i>short</i> summary.")).toBeVisible();
  await expect(page.locator("i, b")).toHaveCount(0);
});
