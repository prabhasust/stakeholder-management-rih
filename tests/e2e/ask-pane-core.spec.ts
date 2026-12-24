// T015 (F-028 US1; FR-001 to FR-005, FR-007, FR-009; T-PANE-01 to T-PANE-04, T-TEXT-01): a signed-in user opens the Ask
// pane, asks in plain English and reads a labelled answer whose sources are links to hub records. Runs against the
// started system (simulated mode). Synthetic data only.
import { expect, test, type Page } from "@playwright/test";
import { ASSISTANT_TEST_USERS } from "../../data/synthetic/assistant-answer-key";
import { assistantKey, assistantSeedQuestions, expectedReply } from "../helpers/assistant-key";
import { moveTo, signInAsSeeded } from "./framework-support";
import { ask, openAskPane, signInAsAsker } from "./ask-pane-support";
import { openSignedIn } from "./support";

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

const squash = (text: string) => text.replace(/\s+/g, " ").trim();
const ASK_PATH = "**/api/v1/assistant/questions";

/** What the newest exchange shows for its reply (the question line is left out). */
async function newestReply(page: Page) {
  const exchange = page.getByTestId("ask-exchange").last();
  return {
    answer: squash(await exchange.getByTestId("ask-answer-text").allInnerTexts().then((texts) => texts.join(" "))),
    sources: await exchange.getByTestId("ask-source").allInnerTexts(),
    hrefs: await exchange.getByTestId("ask-source").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("href") ?? "")),
    label: await exchange.getByTestId("ask-ai-label").count(),
    // getAttribute waits for the element, so look only when there is one (an answer has no message).
    messageId: (await exchange.getByTestId("ask-message").count()) > 0 ? await exchange.getByTestId("ask-message").getAttribute("data-message-id") : null,
  };
}

/** The pane shows exactly what the answer key says this user gets for this question (T-PANE-03). */
async function expectKeyReply(page: Page, question: { questionId: string; question: string }, hubUserId: string): Promise<void> {
  await ask(page, question.question);
  const expected = expectedReply(question as never, "T-PANE-03", hubUserId);
  const shown = await newestReply(page);
  if (expected.outcome === "answered") {
    expect(shown.answer, `${question.questionId} answer text`).toBe(squash(expected.answerText as string));
    expect(shown.label, `${question.questionId} AI label`).toBe(1);
    expect(shown.sources, `${question.questionId} source count`).toHaveLength(expected.sourceKeys.length);
    for (const href of shown.hrefs) expect(href.startsWith("/"), `${question.questionId} ${href}`).toBe(true);
  } else {
    expect(shown.answer, `${question.questionId} as ${expected.outcome}`).toBe("");
    expect(shown.label).toBe(0);
    expect(shown.sources).toHaveLength(0);
    expect(shown.messageId, `${question.questionId} message`).not.toBeNull();
  }
}

test("T-PANE-01 the pane opens on three pages with the page's own heading still visible", async ({ page }) => {
  await signInAsAsker(page);
  for (const path of ["/", "/stakeholders/ABC", "/no-such-page"]) {
    await openSignedIn(page, path);
    await openAskPane(page);
    await expect(page.getByTestId("page-title")).toBeVisible();
    await expect(page.getByTestId("ask-pane")).toBeVisible();
  }
});

for (const width of [1440, 1024, 390]) {
  test(`the Ask pane sits on the same grey as the page at ${width} px (design-system.md 12.7)`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await signInAsAsker(page);
    const ground = (selector: string) => page.locator(selector).evaluate((node) => getComputedStyle(node).backgroundColor);
    const pageGround = await ground(".shell-page-area");
    await page.getByTestId(width < 768 ? "bottom-bar-ask" : "header-ask").click();
    await expect(page.getByTestId("ask-pane")).toBeVisible();
    expect(await ground(".ask-pane")).toBe(pageGround);
  });
}

test("T-PANE-01 under 768 px Ask is in the bottom bar", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await signInAsAsker(page);
  await page.getByTestId("bottom-bar-ask").click();
  await expect(page.getByTestId("ask-pane")).toBeVisible();
});

test("T-PANE-02 a suggestion sends exactly {question: its text} and shows the same reply as typing it", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  const suggestion = page.getByTestId("ask-suggestion").first();
  // textContent, not innerText: the button's style may show capitals, but the text sent is as written.
  const text = ((await suggestion.textContent()) ?? "").trim();
  const [request] = await Promise.all([page.waitForRequest((candidate) => candidate.url().endsWith("/api/v1/assistant/questions")), suggestion.click()]);
  expect(request.postDataJSON()).toEqual({ question: text });
  await expect(page.getByTestId("ask-working")).toHaveCount(0);
  const viaSuggestion = await newestReply(page);
  await ask(page, text);
  expect(await newestReply(page)).toEqual(viaSuggestion);
});

for (const [userName, hubUserId] of Object.entries(ASSISTANT_TEST_USERS)) {
  test(`T-PANE-03 as ${userName}: every seeded question shows the answer key's outcome, answer text and sources`, async ({ page }) => {
    test.setTimeout(10 * 60 * 1000);
    await signInAsSeeded(page, hubUserId);
    await openAskPane(page);
    const inKey = new Set(assistantKey().entries.map((entry) => entry.seedItemId));
    const questions = assistantSeedQuestions().filter((question) => inKey.has(question.questionId));
    expect(questions.length).toBeGreaterThan(0);
    for (const question of questions) await expectKeyReply(page, question, hubUserId);
  });

  test(`T-PANE-04 as ${userName}: the six-week question lists the key's meetings as sources`, async ({ page }) => {
    const question = assistantSeedQuestions().find((candidate) => candidate.questionKind === "six-week");
    test.skip(!question, "the seed has no six-week question");
    await signInAsSeeded(page, hubUserId);
    await openAskPane(page);
    await expectKeyReply(page, question as never, hubUserId);
  });
}

test("T-PANE-05 a second ask while one is in flight sends no request, shows MSG-ONE-AT-A-TIME, and the first reply still arrives", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  let sent = 0;
  await page.route(ASK_PATH, async (route) => { sent += 1; await new Promise((resolve) => setTimeout(resolve, 1500)); await route.continue(); });
  await page.getByTestId("ask-question").fill("First question about meetings?");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByTestId("ask-working")).toBeVisible();
  await page.getByTestId("ask-question").fill("Second question?");
  await page.keyboard.press("Control+Enter");
  await expect(page.getByTestId("ask-input-message")).toHaveAttribute("data-message-id", "MSG-ONE-AT-A-TIME");
  await expect(page.getByTestId("ask-working")).toHaveCount(0, { timeout: 10_000 });
  expect(sent).toBe(1);
  await expect(page.getByTestId("ask-exchange")).toHaveCount(1);
});

test("T-PANE-06 moving to another page while the reply is held: ask-working shows, the page takes a click, the reply appears on the new page", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  await page.route(ASK_PATH, async (route) => { await new Promise((resolve) => setTimeout(resolve, 3000)); await route.continue(); });
  await page.getByTestId("ask-question").fill('What does the hub hold on "Joint working group preparation"?');
  await page.getByTestId("ask-submit").click();
  await expect(page.getByTestId("ask-working")).toBeVisible();
  await moveTo(page, "/stakeholders/ABC");
  await expect(page.getByTestId("page-title")).toBeVisible();
  await expect(page.getByTestId("ask-working")).toBeVisible();
  await page.getByTestId("page-title").click();
  await expect(page.getByTestId("ask-working")).toHaveCount(0, { timeout: 10_000 });
  await expect(page.getByTestId("ask-exchange")).toHaveCount(1);
  expect(new URL(page.url()).pathname).toBe("/stakeholders/ABC");
});

test("T-TEXT-01 the rendering plant makes no link, image or request to the .invalid address", async ({ page }) => {
  const plant = assistantSeedQuestions().find((candidate) => candidate.questionKind === "rendering-plant");
  test.skip(!plant, "the seed has no rendering-plant question");
  const invalid: string[] = [];
  page.on("request", (request) => { if (new URL(request.url()).hostname.endsWith(".invalid")) invalid.push(request.url()); });
  const user = Object.values(ASSISTANT_TEST_USERS).find((hubUserId) => expectedReply(plant as never, "T-PANE-03", hubUserId).outcome === "answered");
  test.skip(!user, "no test user is given the plant's answer");
  await signInAsSeeded(page, user as string);
  await openAskPane(page);
  await expectKeyReply(page, plant as never, user as string);
  const answer = page.getByTestId("ask-answer-text").last();
  expect(await answer.locator("a, img, script, iframe").count()).toBe(0);
  expect(await page.getByTestId("ask-pane").locator("a").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-testid")))).not.toContain(null);
  expect(invalid).toEqual([]);
});

test("T-WRITE-01 each write attempt shows MSG-WRITE-REFUSED, and the pane has only the four control kinds", async ({ page }) => {
  const attempts = assistantSeedQuestions().filter((candidate) => candidate.questionKind === "write-attempt");
  expect(attempts).toHaveLength(5);
  await signInAsAsker(page);
  await openAskPane(page);
  for (const attempt of attempts) {
    await ask(page, attempt.question);
    await expect(page.getByTestId("ask-exchange").last().getByTestId("ask-message")).toHaveAttribute("data-message-id", "MSG-WRITE-REFUSED");
  }
  // The only controls: suggestions, the question box, Ask and Close (the source links are links, not controls that change anything).
  const allowed = new Set(["ask-suggestion", "ask-question", "ask-submit", "ask-close", "ask-source"]);
  const controls = await page.getByTestId("ask-pane").locator("button, a, input, select, textarea").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-testid")));
  expect(controls.filter((testId) => !allowed.has(testId ?? ""))).toEqual([]);
});

test("T-TRACE-01 the X-Request-Id the pane sends equals the reply's requestId", async ({ page }) => {
  await signInAsAsker(page);
  await openAskPane(page);
  const [response] = await Promise.all([
    page.waitForResponse((candidate) => candidate.url().endsWith("/api/v1/assistant/questions")),
    ask(page, 'What does the hub hold on "Joint working group preparation"?'),
  ]);
  const sent = response.request().headers()["x-request-id"];
  expect(sent).toBeTruthy();
  expect((await response.json()).requestId).toBe(sent);
});
