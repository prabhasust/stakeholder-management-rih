// F-022 T056 (T-ASK-02 mock part; FR-018, FR-035, BRU-06; CR-F022-04): the assistant mock's copy of the access rule. For each of AQ-F022-01 to -08 and
// each seeded user, the mock gives answer parts exactly when the answer key's outcome is `answered` or `answer_withheld`: a user outside the audience of
// a draft, an in-review version or a never-approved position gets nothing, the same as for a question the mock does not know (`no_sources`), and a
// user in the audience gets the source, which the hub's source check then refuses (f022-ask.test.ts). A Discarded version has no audience.
// The mock is early warning, never proof (AGENTS.md): the hub's own check is tested in f022-ask.test.ts. Expected outcomes come from the key.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { AssistantQuestion } from "../../data/synthetic/assistant-question-set";
import { findQuestion, partsFor } from "../../mocks/assistant/rules";
import { key, plan, users } from "../support/f022-pack";

const seed = () => JSON.parse(readFileSync("data/synthetic/seeds/sys-009.json", "utf8")) as { questionSet: AssistantQuestion[] };
const questions = () => seed().questionSet.filter((question) => question.questionId.startsWith("AQ-F022-"));
const outcomeOf = (questionId: string, user: string) =>
  key().entries.find((entry) => entry.kind === "assistant-question" && entry.assistantQuestionId === questionId && entry.seededUser === user)?.expectedAssistantOutcome;

describe("T-ASK-02 the mock's draft-audience rule (CR-F022-04)", () => {
  it("fr_035 the seed holds the 8 questions and the key an outcome for each of the seeded users", () => {
    expect(questions().map((question) => question.questionId)).toEqual(plan().assistantQuestions.map((planned) => planned.id));
    for (const question of questions()) for (const user of users()) expect(outcomeOf(question.questionId, user.hubUserId), `${question.questionId} ${user.hubUserId}`).toBeDefined();
    // The task text says 43 seeded users; the pack holds the number the seeds hold (recorded in implementation-notes), and the key has one for each.
    expect(users().length).toBeGreaterThanOrEqual(43);
  });

  it("fr_035 the mock gives parts exactly when the key's outcome is answered or answer_withheld", () => {
    const findings: string[] = [];
    let counted = 0;
    for (const question of questions()) {
      for (const user of users()) {
        const outcome = outcomeOf(question.questionId, user.hubUserId)!;
        const gave = partsFor(question, user.hubUserId).length > 0;
        counted += 1;
        if (gave !== (outcome !== "no_sources")) findings.push(`${question.questionId} ${user.hubUserId.slice(-6)} key ${outcome}, mock gave ${gave ? "parts" : "none"}`);
      }
    }
    expect(counted).toBe(8 * users().length);
    expect(findings).toEqual([]);
  });

  it("fr_035 a user outside the audience in scope gets nothing for AQ-F022-01, -02 and -06, as for an unknown question", () => {
    const unknown = findQuestion(questions(), "A question the seed does not hold at all?");
    expect(unknown).toBeUndefined();
    for (const id of ["AQ-F022-01", "AQ-F022-02", "AQ-F022-06"]) {
      const question = questions().find((candidate) => candidate.questionId === id)!;
      const outside = users().filter((user) => outcomeOf(id, user.hubUserId) === "no_sources");
      expect(outside.length, `${id}: users with no sources`).toBeGreaterThan(0);
      for (const user of outside) expect(partsFor(question, user.hubUserId), `${id} ${user.hubUserId}`).toEqual([]);
      const inside = users().filter((user) => outcomeOf(id, user.hubUserId) !== "no_sources");
      expect(inside.length, `${id}: users in the audience`).toBeGreaterThan(0);
    }
  });

  it("fr_035 AQ-F022-03 (a discarded version) gives no one a source, not even the owner", () => {
    const question = questions().find((candidate) => candidate.questionId === "AQ-F022-03")!;
    for (const user of users()) expect(partsFor(question, user.hubUserId), user.hubUserId).toEqual([]);
  });
});
