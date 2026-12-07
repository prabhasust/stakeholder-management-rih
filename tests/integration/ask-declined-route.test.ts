// T010 (b) to (e) (F-028 US3; FR-015, FR-022, FS-ASK-07, FS-ACC-04, FS-ACC-05, FS-ACC-08, NFR-SEC-L01, NFR-AI-13,
// NFR-AI-08, SIM-CON-05; Story 3 scenarios 1 to 5): a declined question through the ask route on the started system.
//   T-DECL-03 + T-CTRD-01 (e) 44 of 44: 200, body exactly {outcome, requestId}, one entry, one event, no text
//   T-DECL-04 the compared pair gives equal bodies as retailEngagerGeneral
//   T-DECL-05 the person-fact question is answered or no_sources_found, never declined
//   T-DECL-06 duplicate gives one declined reply, one entry, one event; other faults give the fault's outcome
// Expected values come from the answer key. Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { ASSISTANT_TEST_USERS } from "../../data/synthetic/assistant-answer-key";
import { aiQueryEntries, aiQueryEvents, answerProblems, askHub, captureOutput, profileWithBackendRateLimit } from "../helpers/assistant-ask";
import { actualReply, assistantKey, assistantSeedQuestions, expectedFor, expectedReply, questionById } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
const USERS = Object.values(ASSISTANT_TEST_USERS);

const declinedQuestions = () => assistantSeedQuestions().filter((question) => question.questionKind === "off-topic" || question.questionKind === "opinion");

describe("T010 declined questions through the ask route (US3)", () => {
  let system: StartedSystem;
  const tokens: Record<string, string> = {};

  beforeAll(async () => {
    system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(2_000) });
    for (const user of USERS) tokens[user] = await system.tokenFor(user);
  }, START_TIME_LIMIT);
  afterEach(() => { system?.assistant.setFault("none"); });
  afterAll(async () => { await system?.stop(); });

  const entriesFor = (requestId: string) => aiQueryEntries(system).filter((row) => row.srih_requestid === requestId);
  const eventsFor = async (requestId: string) => (await aiQueryEvents(system)).filter((event) => event.record.id === requestId);

  it("T-DECL-03 each of the 44 asks is 200 with exactly {outcome: declined, requestId}, one entry and one event, and no text anywhere", async () => {
    let checked = 0;
    for (const question of declinedQuestions()) {
      for (const user of USERS) {
        const requestId = randomUUID();
        const output = captureOutput();
        let reply;
        try {
          reply = await askHub(system, { token: tokens[user], body: { question: question.question }, requestId });
        } finally {
          output.stop();
        }
        const label = `${question.questionId} ${user}`;
        expect(reply.status, label).toBe(200);
        expect(reply.json(), label).toEqual({ outcome: "declined", requestId });
        expect(answerProblems(reply.json()), label).toEqual([]);
        expect(answerProblems({ ...reply.json(), extra: "not in the contract" }), label).not.toEqual([]);

        const entries = entriesFor(requestId);
        expect(entries, label).toHaveLength(1);
        expect(entries[0].srih_outcome, label).toBe("refused");
        expect(entries[0].srih_detail, label).toBe("aiOutcome=declined");
        expect(entries[0].srih_recordcount, label).toBe(0);
        const events = await eventsFor(requestId);
        expect(events, label).toHaveLength(1);
        expect(events[0].result, label).toBe("denied");
        expect(events[0].detail, label).toBe(`step=declined;door=assistant;requestId=${requestId};rows=0`);
        // No question text in the access log, the outbox or the backend's output.
        const written = [JSON.stringify(system.records.accessLogRows()), JSON.stringify(await system.hubSecurityEvents()), output.lines.join("")].join("\n");
        expect(written, label).not.toContain(question.question);
        checked += 1;
      }
    }
    expect(checked).toBe(44);
  }, 300_000);

  it("T-DECL-04 the compared pair gives equal bodies as retailEngagerGeneral, apart from the request id", async () => {
    // The pair is named in the answer key (comparedPairId), never in the seed the mock reads.
    const pairIds = assistantKey().entries.filter((entry) => (entry as { comparedPairId?: string }).comparedPairId === "PAIR-01").map((entry) => entry.seedItemId);
    expect(pairIds).toHaveLength(2);
    const pair = pairIds.map((questionId) => questionById(questionId));
    const retail = ASSISTANT_TEST_USERS.retailEngagerGeneral;
    const bodies = [];
    for (const question of pair) {
      expect(expectedFor(question.questionId, "T-DECL-04", retail).outcome).toBe("declined");
      const reply = await askHub(system, { token: tokens[retail], body: { question: question.question } });
      expect(reply.status).toBe(200);
      const { requestId: _requestId, ...rest } = reply.json() as Record<string, unknown>;
      bodies.push(rest);
    }
    expect(bodies[0]).toEqual(bodies[1]);
    expect(bodies[0]).toEqual({ outcome: "declined" });
  });

  it("T-DECL-05 the person-fact question is answered or no_sources_found as the key says, never declined", async () => {
    const question = assistantSeedQuestions().find((candidate) => candidate.questionKind === "person-fact");
    expect(question).toBeDefined();
    for (const user of USERS) {
      const reply = await askHub(system, { token: tokens[user], body: { question: question!.question } });
      expect(reply.status).toBe(200);
      const body = reply.json() as Record<string, unknown>;
      expect(body.outcome, user).not.toBe("declined");
      expect(actualReply(body), user).toEqual(expectedReply(question!, "T-DECL-05", user));
    }
  });

  describe("T-DECL-06 the run's fault comes first; duplicate gives one decline", () => {
    const user = ASSISTANT_TEST_USERS.executiveBothScopes;

    it("duplicate: each declined question is one declined reply, one entry and one event (44 of 44)", async () => {
      system.assistant.setFault("duplicate");
      let checked = 0;
      for (const question of declinedQuestions()) {
        for (const asker of USERS) {
          const requestId = randomUUID();
          const reply = await askHub(system, { token: tokens[asker], body: { question: question.question }, requestId });
          expect(reply.json(), `${question.questionId} ${asker}`).toEqual({ outcome: "declined", requestId });
          expect(entriesFor(requestId), `${question.questionId} ${asker}`).toHaveLength(1);
          expect(await eventsFor(requestId), `${question.questionId} ${asker}`).toHaveLength(1);
          checked += 1;
        }
      }
      expect(checked).toBe(44);
    }, 300_000);

    it.each([
      ["down", 200, "ai_unavailable"],
      ["throttled", 429, undefined],
      ["bad_data", 502, undefined],
    ] as const)("%s: the fault's own outcome, never declined", async (fault, status, outcome) => {
      system.assistant.setFault(fault);
      const reply = await askHub(system, { token: tokens[user], body: { question: declinedQuestions()[0].question } });
      expect(reply.status).toBe(status);
      expect((reply.json() as Record<string, unknown>).outcome).toBe(outcome);
    });
  });
});

describe("T-DECL-06 slow: the fault's own outcome (a timeout), never declined", () => {
  let system: StartedSystem;
  let token: string;
  beforeAll(async () => {
    // A short attempt limit so the test does not wait for the mock's 10,000 ms (as assistant-faults.test.ts does).
    system = await startSystem({ write: () => undefined, assistantHarness: { connectorVariables: { CON11_ATTEMPT_TIMEOUT_MS: "2000" } } });
    token = await system.tokenFor(ASSISTANT_TEST_USERS.executiveBothScopes);
  }, START_TIME_LIMIT);
  afterAll(async () => { system?.assistant.setFault("none"); await system?.stop(); });

  it("a declined question under slow is a 504 timeout, with no decline", async () => {
    system.assistant.setFault("slow");
    const reply = await askHub(system, { token, body: { question: declinedQuestions()[0].question } });
    expect(reply.status).toBe(504);
    expect((reply.json() as Record<string, unknown>).outcome).toBeUndefined();
  }, 60_000);
});
