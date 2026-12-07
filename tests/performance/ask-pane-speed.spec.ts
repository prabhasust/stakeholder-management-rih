// T-SPEED-01 (F-028 T027; FR-009, NFR-PERF-05 [Proposed, not binding]): every seeded question with an answer-key entry
// is asked once from the pane at normal mock speed; at least 90% show their reply within 30,000 ms. The first
// measurement is copied into implementation-notes.md by a person or by T028. Synthetic data only.
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { assistantKey, assistantSeedQuestions } from "../helpers/assistant-key";
import { ask, openAskPane, signInAsAsker } from "../e2e/ask-pane-support";

const LIMIT_MS = 30_000;
const SHARE = 0.9;

test("at least 90% of the seeded questions show a reply within 30 seconds", async ({ page }) => {
  const inKey = new Set(assistantKey().entries.map((entry) => entry.seedItemId));
  const questions = assistantSeedQuestions().filter((question) => inKey.has(question.questionId));
  expect(questions.length).toBeGreaterThan(0);

  await signInAsAsker(page);
  await openAskPane(page);
  const milliseconds: number[] = [];
  for (const question of questions) {
    const started = Date.now();
    await ask(page, question.question);
    milliseconds.push(Date.now() - started);
  }

  const withinLimit = milliseconds.filter((value) => value <= LIMIT_MS).length;
  const sorted = [...milliseconds].sort((a, b) => a - b);
  mkdirSync(".local", { recursive: true });
  writeFileSync(".local/ask-pane-speed.json", JSON.stringify({
    questions: questions.length, withinLimit, limitMs: LIMIT_MS,
    medianMs: sorted[Math.floor(sorted.length / 2)], slowestMs: sorted[sorted.length - 1],
  }, null, 2));
  expect(withinLimit / questions.length).toBeGreaterThanOrEqual(SHARE);
});
