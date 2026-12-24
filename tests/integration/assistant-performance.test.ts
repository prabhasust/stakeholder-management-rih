// T019 T-PERF-01 (NFR-001, NFR-PERF-05 [Proposed], P-02; SC-002): the 65 seed questions, each asked once through the
// started system at the mock's normal speed, are answered within 30 s at least 90% of the time. Simulated timing
// only: real timing is F-036. Each question is asked by the first user the key answers it for, so the hub's source
// reads are part of the time; a question the key answers for nobody is asked by U1. Synthetic data only.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { askHub } from "../helpers/assistant-ask";
import { assistantKey, assistantSeedQuestions, U1, U2, U3, U4 } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
const QUESTION_LIMIT_MILLISECONDS = 30_000;
const SHARE_WITHIN_LIMIT = 0.9;

/** The first of U1 to U4 the key gives an answer for this question, or U1. */
function askerOf(questionId: string): string {
  const entry = assistantKey().entries.find((candidate) => candidate.seedItemId === questionId);
  for (const user of [U1, U2, U3, U4]) {
    if (entry?.connectorTests.some((test) => test.expectedByUser[user]?.outcome === "answered")) return user;
  }
  return U1;
}

describe("T019 T-PERF-01 the 65 questions at normal speed (NFR-001)", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("nfr_001 at least 90% of the 65 questions are answered within 30 s", async () => {
    const questions = assistantSeedQuestions();
    expect(questions).toHaveLength(92); // 65 of F-019, 14 of F-028 (CR-F028-03), 8 of F-022 (AQ-F022-01 to -08) and 5 of F-029 (AQ-F029-01 to -05); seed-routing records them
    const tokens = new Map<string, string>();
    const durations: number[] = [];
    for (const question of questions) {
      const user = askerOf(question.questionId);
      if (!tokens.has(user)) tokens.set(user, await system.tokenFor(user));
      const started = performance.now();
      const reply = await askHub(system, { token: tokens.get(user), body: { question: question.question } });
      durations.push(performance.now() - started);
      expect(reply.status, question.questionId).toBe(200);
    }
    const within = durations.filter((milliseconds) => milliseconds <= QUESTION_LIMIT_MILLISECONDS).length;
    console.log(`T-PERF-01 observed: ${within} of ${durations.length} within 30 s; slowest ${Math.round(Math.max(...durations))} ms`);
    expect(within / durations.length).toBeGreaterThanOrEqual(SHARE_WITHIN_LIMIT);
  }, 65 * QUESTION_LIMIT_MILLISECONDS);
});
