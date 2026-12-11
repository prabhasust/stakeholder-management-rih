// F-020 T061 (TS T-OFF-02, T-WAIT-01; FR-008, FR-024, NFR-PERF-02; UI contract AIC-01, AIC-08, AIC-09): what a person sees when AI
// suggestions are not there, and that the review never waits for them. Written before T062's screen part; it fails until then.
//   - AI switched off: the card says "AI suggestions are switched off"; the assistant down: "AI suggestions are not available now";
//     in both the review is F-018's own, usable at once
//   - the assistant slow (10 s, attempt limit 8 s in this run): the review shows F-018's values with its "Preparing AI suggestions"
//     line, and Confirm and Discard are accepted before the proposal arrives
// The user and item come from the AI capture answer key (tests/e2e/ai-capture-support.ts).
import { expect, test, type APIRequestContext } from "@playwright/test";
import { resetRecords, webMode } from "./framework-support";
import { SHOWCASE_CASE, everyFieldSuggest, itemOwnedBy, openReviewAs, showcaseUser } from "./ai-capture-support";

test.skip(webMode() !== "simulated", "The simulated system and its pack are needed.");
test.use({ viewport: { width: 1440, height: 900 } });

type AssistantFault = "none" | "down" | "slow";

async function setAssistantFault(request: APIRequestContext, mode: AssistantFault): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_CONTROL_URL}/v1/mock-runs/${process.env.SRIH_E2E_ASSISTANT_RUN_ID}/fault`, {
    headers: { authorization: `Bearer ${process.env.SRIH_E2E_ASSISTANT_CREDENTIAL}` },
    data: { mode },
  });
  expect(reply.status()).toBe(204);
}

async function setAiSwitch(request: APIRequestContext, enabled: boolean): Promise<void> {
  const reply = await request.put(`${process.env.SRIH_E2E_BFF_URL}/api/v1/ai/switch`, {
    headers: { authorization: `Bearer ${process.env.SRIH_E2E_ADMIN_TOKEN}` }, data: { enabled },
  });
  expect(reply.status()).toBe(200);
}

test.beforeEach(async ({ request }) => {
  await resetRecords(request);
  await everyFieldSuggest(request);
});
test.afterEach(async ({ request }) => {
  await setAssistantFault(request, "none");
  await setAiSwitch(request, true);
});

const STATE_WAIT = { timeout: 25_000 };
const SWITCHED_OFF = "AI suggestions are switched off";
const NOT_AVAILABLE = "AI suggestions are not available now";
const PREPARING = "Preparing AI suggestions…";

test("T-OFF-02 AI switched off: the review says so, and is F-018's own", async ({ page, request }) => {
  await setAiSwitch(request, false);
  const user = showcaseUser();
  await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));

  await expect(page.getByText(SWITCHED_OFF)).toBeVisible(STATE_WAIT);
  await expect(page.getByText(NOT_AVAILABLE)).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Review suggested record" })).toHaveCount(0);
  await expect(page.getByTestId("ai-value")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Confirm and save" })).toBeEnabled();
});

test("T-OFF-02 the assistant down: the review says AI suggestions are not available now, and is F-018's own", async ({ page, request }) => {
  await setAssistantFault(request, "down");
  const user = showcaseUser();
  await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));

  await expect(page.getByText(NOT_AVAILABLE)).toBeVisible(STATE_WAIT);
  await expect(page.getByText(SWITCHED_OFF)).toHaveCount(0);
  await expect(page.getByTestId("ai-value")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Confirm and save" })).toBeEnabled();
});

test.describe("T-WAIT-01 the assistant is slow", () => {
  test.beforeEach(async ({ request }) => { await setAssistantFault(request, "slow"); });

  test("the review shows F-018's values and the preparing line, and Discard is accepted before the proposal arrives", async ({ page }) => {
    const user = showcaseUser();
    await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
    const started = Date.now();

    await expect(page.getByText(PREPARING).first()).toBeVisible();
    await expect(page.getByLabel("Title (Required)")).not.toHaveValue("");
    await expect(page.getByRole("button", { name: "Confirm and save" })).toBeEnabled();
    const inbox = page.getByRole("listbox", { name: "Items to confirm" }).getByRole("option");
    const before = await inbox.count();

    await page.getByRole("button", { name: "Discard" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Discard" }).click();
    await expect(inbox).toHaveCount(before - 1);
    expect(Date.now() - started, "done before the assistant's attempt limit of 8 s").toBeLessThan(8_000);
  });

  test("the review accepts Confirm before the proposal arrives, and saves the interaction as F-018 does", async ({ page }) => {
    const user = showcaseUser();
    await openReviewAs(page, user, itemOwnedBy(SHOWCASE_CASE, user));
    const started = Date.now();
    await expect(page.getByText(PREPARING).first()).toBeVisible();

    // F-018's confirm rule: one of our own people must be on the interaction, with a role.
    await page.getByLabel("Sensitivity (Required)").selectOption("general");
    await page.getByLabel("Add someone").fill("Synth Internal");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await page.getByRole("button", { name: /^Add Synth Internal/ }).first().click();
    await page.getByLabel(/^Role for Synth Internal/).selectOption({ label: "Distributor" });
    // The people the review matched need a role as well (F-018's rule), as in capture-review-edit.spec.ts.
    await page.getByLabel(/^Role for (?!Synth Internal)/).first().selectOption({ index: 1 });
    // Still waiting for the assistant at the moment of the click: this is the case the test is about.
    await expect(page.getByText(PREPARING).first()).toBeVisible();
    await page.getByRole("button", { name: "Confirm and save" }).click();

    await expect(page.getByText("Saved as an interaction.")).toBeVisible({ timeout: 7_000 });
    expect(Date.now() - started, "saved before the assistant's attempt limit of 8 s").toBeLessThan(8_000);
  });
});
