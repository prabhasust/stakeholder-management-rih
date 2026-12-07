// T020 (F-028 US2; FR-012 to FR-014, F019-FR-033, F019-FR-034, SIM-DAT-06, NFR-RF-01, NFR-RF-04; T-FENCE-01, T-FENCE-05):
// F-019's permission pack re-run in this feature's suite, after the changes of T004 to T011 (the `declined` outcome, the
// new seed questions), through the started system; and a source link opened after the user's access was removed.
// Expected values come from the answer key, never from the mock or the hub. Early warning against the mock's copy of
// the access rules; the evidence is the sandbox run. Synthetic data only.
//
// Regression guard: this suite runs after the work it checks and cannot fail first. The mutation that makes T-FENCE-01
// fail (let the route return one source the user may not open) is recorded in implementation-notes.md.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { askHub, profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { actualReply, assistantSeedQuestions, expectedFor, expectedReply, U1, U2, U3, U4 } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callHub } from "../helpers/assistant-ask";

const START_TIME_LIMIT = 300_000;
const PACK_TIME_LIMIT = 300_000;
const TEST_USERS = [U1, U2, U3, U4] as const;

describe("T-FENCE-01 and T-FENCE-05: what the pane's route returns follows the answer key and the user's access", () => {
  let system: StartedSystem;
  const tokens: Record<string, string> = {};

  beforeAll(async () => {
    system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(2_000) });
    for (const user of TEST_USERS) tokens[user] = await system.tokenFor(user);
  }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("T-FENCE-01 the 50 permission questions × four users: 200 of 200 equal the answer key", async () => {
    const questions = assistantSeedQuestions().filter((question) => question.permissionPack);
    expect(questions).toHaveLength(50);
    const differing: string[] = [];
    let asked = 0;
    for (const question of questions) {
      for (const user of TEST_USERS) {
        const reply = await askHub(system, { token: tokens[user], body: { question: question.question }, requestId: randomUUID() });
        asked += 1;
        const matches = reply.status === 200
          && JSON.stringify(actualReply(reply.json())) === JSON.stringify(expectedReply(question, "T-PERM-01", user));
        if (!matches) differing.push(`${question.questionId} ${user}`);
      }
    }
    expect(asked).toBe(200);
    expect(differing).toEqual([]);
  }, PACK_TIME_LIMIT);

  it("T-FENCE-05 a source link opened after the user's access was removed gives the record page's missing-record reply", async () => {
    // A permission question the key answers for U1 from hub records alone, so every source has a record page to open.
    const question = assistantSeedQuestions().find((candidate) => candidate.permissionPack
      && expectedFor(candidate.questionId, "T-PERM-01", U1).outcome === "answered"
      && candidate.answerParts.every((part) => part.sources.every((source) => source.backend === "SYS-006")));
    if (!question) throw new Error("The seed has no permission question answered for U1 from hub records alone.");

    const reply = await askHub(system, { token: tokens[U1], body: { question: question.question }, requestId: randomUUID() });
    expect(reply.json().outcome).toBe("answered");
    const source = (reply.json().sources as Array<Record<string, string>>)[0];
    // The source's link is the hub page route `/records/{table}/{id}`; the record page reads it from the same path under /api/v1.
    expect(source.link).toMatch(/^\/records\/[^/]+\/[^/]+$/);
    // The record page asks for named fields; the subject is enough to tell the record from the missing-record reply.
    const path = `/api/v1${source.link}?fields=subject`;
    const beforeRemoval = await callHub(system, "GET", path, tokens[U1]);
    if (beforeRemoval.status !== 200) throw new Error(`${path} gave ${beforeRemoval.status}: ${JSON.stringify(beforeRemoval.json())}`);

    try {
      // F-009's mover lands in the records store's access for the user; the same move T-MOV-01 makes.
      system.records.changeUserAccess(U1, { scopes: [] });
      const afterRemoval = await callHub(system, "GET", path, tokens[U1]);
      expect(afterRemoval.status).toBe(404);
      expect(afterRemoval.json()).toMatchObject({ type: "urn:srih:problem:not_found", status: 404 });
    } finally {
      system.records.reset();
    }
  }, PACK_TIME_LIMIT);

  it("a declined question (F-028) gives the same body to every user: outcome and request id only", async () => {
    const declined = assistantSeedQuestions().find((question) => question.questionKind === "off-topic");
    if (!declined) throw new Error("The seed has no off-topic question.");
    for (const user of TEST_USERS) {
      const reply = await askHub(system, { token: tokens[user], body: { question: declined.question }, requestId: randomUUID() });
      expect(reply.json()).toEqual({ outcome: "declined", requestId: reply.json().requestId });
    }
  });
});
