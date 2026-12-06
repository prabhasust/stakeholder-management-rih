// T015 (F-028 US1; FR-001 to FR-005, FR-007, FR-009; T-PANE-01 to T-PANE-04, T-TEXT-01): a signed-in user opens the Ask
// pane, asks in plain English and reads a labelled answer whose sources are links to hub records. Runs against the
// started system (simulated mode). Synthetic data only.
import { expect, test } from "@playwright/test";
import { ask, openAskPane, signInAsAsker } from "./ask-pane-support";

test.use({ viewport: { width: 1280, height: 900 } });

test("the Ask button opens a pane beside the page and Esc closes it, returning focus to the button", async ({ page }) => {
  await signInAsAsker(page);
  await expect(page.getByTestId("ask-pane")).toHaveCount(0);
  await openAskPane(page);
  await expect(page.getByTestId("ask-question")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("ask-pane")).toHaveCount(0);
  await expect(page.getByTestId("header-ask")).toBeFocused();
});

test("an empty question sends nothing and shows the fixed message", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  await page.getByTestId("ask-submit").click();
  await expect(page.getByTestId("ask-input-message")).toHaveAttribute("data-message-id", "MSG-QUESTION-EMPTY");
  await expect(page.getByTestId("ask-exchange")).toHaveCount(0);
});

test("a question gets one exchange: the AI label shows, and every source is a link inside the hub", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  await ask(page, 'What does the hub hold on "Joint working group preparation"?');
  await expect(page.getByTestId("ask-exchange")).toHaveCount(1);
  // The reply is an answer or a fixed message for this account; an answer must carry the label and its sources.
  if (await page.getByTestId("ask-answer-text").count()) {
    await expect(page.getByTestId("ask-ai-label")).toContainText("AI");
    const links = page.getByTestId("ask-source");
    expect(await links.count()).toBeGreaterThan(0);
    for (const href of await links.evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href") ?? ""))) {
      expect(href.startsWith("/")).toBe(true);
    }
  } else {
    await expect(page.getByTestId("ask-message")).toHaveCount(1);
    await expect(page.getByTestId("ask-ai-label")).toHaveCount(0);
  }
});

test("a source opens inside the hub in the same tab", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  await ask(page, 'What does the hub hold on "Joint working group preparation"?');
  const first = page.getByTestId("ask-source").first();
  test.skip((await first.count()) === 0, "this account is shown a fixed message for this question");
  await first.click();
  await expect(page).toHaveURL(/\/records\//);
});
