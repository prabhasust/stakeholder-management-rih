// F-020 T055 (TS T-SEN-01 screen part; FR-022, BRU-14, FS-AIC-01, NFR-UX-04): the sentiment the review shows to a holder of the
// column profile (U1, the showcase email CAP-C37). Written before the screen part (T058); it fails until `SentimentField.tsx`.
//   - one sentiment value, with "AI suggested", and the BRU-14 reminder beside it, in the same row
//   - with sentiment Off, there is no sentiment row and no reminder
// The value expected comes from the answer key (tests/e2e/ai-capture-support.ts), never from the screen.
import { expect, test } from "@playwright/test";
import { resetRecords, webMode } from "./framework-support";
import { SHOWCASE_CASE, everyFieldSuggest, expectedFor, itemOwnedBy, openReviewAs, showcaseUser } from "./ai-capture-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });

const PROPOSAL_WAIT = { timeout: 20_000 };
const REMINDER = "Sentiment about people must be professional and factual.";

test.describe("T-SEN-01 sentiment in Suggest", () => {
  test.beforeEach(async ({ request }) => {
    await resetRecords(request);
    await everyFieldSuggest(request);
  });

  test("the sentiment is marked AI suggested and the reminder is beside it", async ({ page }) => {
    const user = showcaseUser();
    await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
    const card = page.getByRole("region", { name: "Review suggested record" });
    await expect(card).toBeVisible(PROPOSAL_WAIT);

    const keyed = expectedFor(SHOWCASE_CASE, user).expectedProposal.find((row) => row.field === "sentiment");
    expect(keyed, "the key gives U1 a sentiment").toBeDefined();
    const row = card.getByTestId("ai-value").filter({ hasText: /^Sentiment:/ });
    await expect(row).toHaveCount(1);
    await expect(row.getByTestId("ai-label")).toHaveText("AI suggested");
    await expect(row).toContainText(new RegExp(keyed!.value, "i"));
    await expect(row.getByText(REMINDER)).toBeVisible();
  });
});

test.describe("T-SEN-01 sentiment Off", () => {
  test.beforeEach(async ({ request }) => {
    await resetRecords(request);
    const off = await request.put(`${process.env.SRIH_E2E_BFF_URL}/api/v1/ai/field-modes/capture-item/sentiment`, {
      headers: { authorization: `Bearer ${process.env.SRIH_E2E_ADMIN_TOKEN}` }, data: { mode: "off" },
    });
    expect(off.status()).toBe(200);
  });

  test("no sentiment row and no reminder", async ({ page }) => {
    const user = showcaseUser();
    await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
    const card = page.getByRole("region", { name: "Review suggested record" });
    await expect(card).toBeVisible(PROPOSAL_WAIT);
    await expect(card.getByTestId("ai-value").first()).toBeVisible(PROPOSAL_WAIT);

    await expect(card.getByText(/^Sentiment:/)).toHaveCount(0);
    await expect(page.getByText(REMINDER)).toHaveCount(0);
  });
});
