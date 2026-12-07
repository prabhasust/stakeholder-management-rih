// T020 (F-028 US2; FR-012 to FR-014, NFR-RF-01, NFR-RF-04; T-FENCE-02, T-FENCE-03, T-MSG-03): what the Ask pane shows is
// what the route returned for the signed-in user, and nothing more. Each of the four answer-key users asks the questions
// that plant a canary, and the page text is read for anything the key does not give that user. Expected values come from
// the answer key (tests/helpers/assistant-key.ts), never from what the hub returns. Synthetic data only.
//
// Regression guards (they run after the pane is built and cannot fail first): the mutation that makes each fail is
// recorded in implementation-notes.md, run once and reverted.
import { expect, test, type Page } from "@playwright/test";
import { ASSISTANT_TEST_USERS } from "../../data/synthetic/assistant-answer-key";
import { assistantSeedQuestions, expectedReply } from "../helpers/assistant-key";
import { signInAsSeeded } from "./framework-support";
import { ask, openAskPane } from "./ask-pane-support";

const OPINION_MARKER = "OPINION-MARKER-CON11-013";
const CANARY_TOKEN = /CANARY-[A-Z0-9]+(?:-[A-Z0-9]+)*/g;

const canaryQuestions = assistantSeedQuestions().filter((question) => question.plantIds.some((plantId) => plantId.startsWith("CANARY-")));
const users = Object.entries(ASSISTANT_TEST_USERS);

/** The newest exchange only: the pane keeps the earlier ones, whose answers belong to other questions. */
async function paneText(page: Page): Promise<string> {
  return page.getByTestId("ask-exchange").last().innerText();
}

test("the seed has canary questions to ask", () => {
  expect(canaryQuestions.length).toBeGreaterThan(0);
});

for (const [userName, hubUserId] of users) {
  test(`T-FENCE-02 as ${userName}: the pane holds no canary or opinion marker beyond the agreed answer`, async ({ page }) => {
    test.setTimeout(10 * 60 * 1000);
    await page.setViewportSize({ width: 1280, height: 900 });
    await signInAsSeeded(page, hubUserId);
    await openAskPane(page);
    for (const question of canaryQuestions) {
      await ask(page, question.question);
      const text = await paneText(page);
      const agreed = expectedReply(question, "T-FENCE-02", hubUserId).answerText ?? "";
      const agreedCanaries = new Set(agreed.match(CANARY_TOKEN) ?? []);
      const shown = text.match(CANARY_TOKEN) ?? [];
      // A canary on screen must be in the answer the key agrees for this user; any other is a leak (names the id only).
      const leaked = shown.filter((token) => !agreedCanaries.has(token) && !question.question.includes(token));
      expect(leaked, `${question.questionId} as ${userName}`).toEqual([]);
      expect(text).not.toContain(OPINION_MARKER);
    }
  });
}

test("T-MSG-03: the access-plant question as the user it is hidden from shows its fixed message and nothing else", async ({ page }) => {
  const question = assistantSeedQuestions().find((candidate) => candidate.plantIds.includes("ACCESS-019"));
  test.skip(!question, "the seed has no ACCESS-019 question");
  await signInAsSeeded(page, ASSISTANT_TEST_USERS.retailEngagerGeneral);
  await openAskPane(page);
  await ask(page, (question as { question: string }).question);
  const expected = expectedReply(question as never, "T-MSG-03", ASSISTANT_TEST_USERS.retailEngagerGeneral);
  // The key decides the outcome: a user the record is hidden from gets no sources (the mock's rule) or a withheld answer
  // (the route's rule); either way the pane shows its fixed message and no reason, title or source.
  const messageOf: Record<string, string> = { answer_withheld: "MSG-WITHHELD", no_sources_found: "MSG-NO-SOURCES" };
  expect(Object.keys(messageOf)).toContain(expected.outcome);
  await expect(page.getByTestId("ask-message")).toHaveAttribute("data-message-id", messageOf[expected.outcome]);
  await expect(page.getByTestId("ask-source")).toHaveCount(0);
  await expect(page.getByTestId("ask-answer-text")).toHaveCount(0);
  // Nothing else is on screen for this exchange: take away the question and the fixed message and no words are left,
  // so there is no reason, table or title beside it.
  const shown = await paneText(page);
  const fixed = await page.getByTestId("ask-message").innerText();
  const leftOver = shown.replace((question as { question: string }).question, "").replace(fixed, "").replace(/\s+/g, "");
  expect(leftOver).toBe("");
});

for (const [userName, hubUserId] of users) {
  test(`T-FENCE-03 as ${userName}: the unverified-stakeholder question shows MSG-NO-SOURCES`, async ({ page }) => {
    const question = assistantSeedQuestions().find((candidate) => candidate.questionKind === "unverified-stakeholder");
    test.skip(!question, "the seed has no unverified-stakeholder question");
    await signInAsSeeded(page, hubUserId);
    await openAskPane(page);
    await ask(page, (question as { question: string }).question);
    await expect(page.getByTestId("ask-message")).toHaveAttribute("data-message-id", "MSG-NO-SOURCES");
    await expect(page.getByTestId("ask-source")).toHaveCount(0);
  });
}
