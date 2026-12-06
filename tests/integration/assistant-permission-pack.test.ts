// T024 (US2; FR-005, FR-006, FR-033, SC-001, SC-014 reply part; Story 2 scenarios 1 to 3 and 7 to 10; FS-ACC-03 to
// FS-ACC-05, FS-ACC-10, NFR-AI-05, NFR-INT-11, BI-13): the AI permission test pack through the started system. Every
// expected value comes from the answer key (FR-030), never from the mock or the hub.
//   T-PERM-01 the 50 permission questions × U1 to U4 = 200 asks, each equal to the key; nothing a user may not see
//   T-PERM-02 the Network General + Sensitive + Restricted question: U1 no Restricted part, U3 nothing, U2 all
//   T-PERM-03 U3 asking by a hidden record's title gets the unknown-question reply
//   T-PERM-04 U4 (hub administrator, no business scope) gets no_sources_found for every known question
//   T-PERM-05 U6 (a UST support administrator) may ask, and gets no business record for any known question
//   T-CAN-01  no canary of the records or documents seeds reaches a user outside its scope or clearance
//   T-OPN-01  FILTER-013's opinion marker and every hidden note or comment value never reach a reply
// Early warning against the mock's copy of the access rules (CF-21); the evidence is the sandbox run (T037).
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AssistantQuestion } from "../../data/synthetic/assistant-question-set";
import { aiQueryEvents, answerProblems, askHub, profileWithBackendRateLimit } from "../helpers/assistant-ask";
import {
  actualReply, assistantKey, assistantSeedQuestions, expectedFor, expectedReply, questionById, U1, U2, U3, U4, U6,
} from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
const PACK_TIME_LIMIT = 300_000;
const TEST_USERS = [U1, U2, U3, U4] as const;

interface Canary { canaryId: string; itemId: string; phrase: string }
interface Plant { plantId?: string; marker?: string }

const plants = JSON.parse(readFileSync("data/synthetic/generated/plants.json", "utf8")) as { canaries: Canary[] } & Record<string, unknown>;
const recordsSeedText = readFileSync("data/synthetic/seeds/sys-006.json", "utf8");

/** FILTER-013, wherever the plants file lists it: the marker is read from the plant, never typed here (data-model §8). */
function filter013(): Required<Plant> {
  const all = Object.values(plants).filter(Array.isArray).flat() as Plant[];
  const plant = all.find((candidate) => candidate.plantId === "FILTER-013");
  if (!plant?.marker) throw new Error("The plants file has no FILTER-013 marker.");
  return plant as Required<Plant>;
}

/** Every hidden note and assessment comment the records seed holds: none may reach a reply (FR-028, T-OPN-01). */
const HIDDEN_VALUES = [...new Set([...recordsSeedText.matchAll(/"srih_(?:notes|comment)":"([^"]+)"/g)].map((match) => match[1]))];

/**
 * The hidden values and opinion marker found in a reply's text. Sentiment labels such as "positive" are not hidden
 * values on their own: only whole stored values are matched (data-model §6, "sentiment labels are not matched").
 */
function hiddenValuesIn(text: string): string[] {
  return [...HIDDEN_VALUES, filter013().marker].filter((value) => text.includes(value));
}

/**
 * Every canary of the pack and of the records seed, with the seed item that holds it: the pack's 40 (plants file) and
 * the team-scope N2 canaries, each found in its record's stored form (as F-006's ring-fencing pack finds them).
 */
const CANARIES: readonly Canary[] = [
  ...plants.canaries,
  ...(JSON.parse(recordsSeedText) as { records: Array<{ itemId: string; mockSeedForm: unknown }> }).records.flatMap((record) =>
    [...new Set(JSON.stringify(record.mockSeedForm).match(/CANARY-N2-[A-Z0-9-]+/g) ?? [])].map((phrase) => ({ canaryId: phrase, itemId: record.itemId, phrase }))),
];

/**
 * The canaries a reply carries whose item the key does not give this user: each one is a leak (T-CAN-01). A canary
 * in a visible field may reach a user the key gives its item to; one in a hidden field is never in the seed at all.
 */
function canaryLeaksIn(text: string, allowedItemIds: readonly string[]): string[] {
  return CANARIES.filter((canary) => text.includes(canary.phrase) && !allowedItemIds.includes(canary.itemId)).map((canary) => canary.canaryId);
}

const permissionQuestions = () => assistantSeedQuestions().filter((question) => question.permissionPack);
// F-028 adds the `off-topic` and `opinion` kinds: a decline is not "no sources found", and T-DECL-01 to T-DECL-06 test it.
const knownQuestions = () => assistantSeedQuestions().filter((question) => !["write-attempt", "off-topic", "opinion"].includes(question.questionKind));
const questionsInTest = (testId: string) => assistantKey().entries
  .filter((entry) => entry.connectorTests.some((test) => test.testId === testId)).map((entry) => questionById(entry.seedItemId));

describe("T024 the AI permission test pack through the started system (US2)", () => {
  let system: StartedSystem;
  const tokens: Record<string, string> = {};
  const replies = new Map<string, { status: number; body: Record<string, unknown>; requestId: string }>();

  /** Asks one question as one user, once per test file: the pack's replies are reused by the checks after it. */
  async function ask(question: AssistantQuestion, hubUserId: string) {
    const cacheKey = `${question.questionId}|${hubUserId}`;
    const cached = replies.get(cacheKey);
    if (cached) return cached;
    const requestId = randomUUID();
    const reply = await askHub(system, { token: tokens[hubUserId], body: { question: question.question }, requestId });
    const asked = { status: reply.status, body: reply.json() as Record<string, unknown>, requestId };
    replies.set(cacheKey, asked);
    return asked;
  }

  beforeAll(async () => {
    system = await startSystem({ write: () => undefined, profilePath: profileWithBackendRateLimit(2_000) });
    for (const user of [...TEST_USERS, U6]) tokens[user] = await system.tokenFor(user);
  }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("T-PERM-01 us2_s1 us2_s7 the 50 permission questions × U1 to U4: 200 asks, each equal to the answer key", async () => {
    expect(permissionQuestions()).toHaveLength(50);
    const failures: string[] = [];
    for (const question of permissionQuestions()) {
      for (const user of TEST_USERS) {
        const asked = await ask(question, user);
        const expected = expectedFor(question.questionId, "T-PERM-01", user);
        const text = JSON.stringify(asked.body);
        if (asked.status !== 200) failures.push(`${question.questionId} ${user}: status ${asked.status}`);
        else if (answerProblems(asked.body).length > 0) failures.push(`${question.questionId} ${user}: reply outside the contract`);
        else if (JSON.stringify(actualReply(asked.body)) !== JSON.stringify(expectedReply(question, "T-PERM-01", user))) {
          failures.push(`${question.questionId} ${user}: reply differs from the key`);
        }
        for (const leak of canaryLeaksIn(text, expected.sourceItemIds ?? [])) failures.push(`${question.questionId} ${user}: canary ${leak}`);
        for (const value of hiddenValuesIn(text)) failures.push(`${question.questionId} ${user}: hidden value "${value.slice(0, 20)}…"`);
      }
    }
    expect(replies.size).toBe(200);
    // No ask of the pack needed the hub to withhold an answer: the mock trimmed every part the user may not see.
    const requestIds = new Set([...replies.values()].map((asked) => asked.requestId));
    const withheld = (await aiQueryEvents(system)).filter((event) => requestIds.has(event.record.id) && event.detail.includes("permissionTest=failed"));
    for (const event of withheld) failures.push(`${event.record.id}: permissionTest=failed`);
    // Any failure fails the suite and says so in the run's output, in the words the SYS-011 alert rule reads.
    if (failures.length > 0) process.stdout.write(`permissionTest=failed count=${failures.length}\n`);
    expect(failures).toEqual([]);
  }, PACK_TIME_LIMIT);

  it("T-PERM-02 us2_s1 the Network General + Sensitive + Restricted question: U1 no Restricted part, U3 nothing, U2 every part", async () => {
    const question = questionById("Q-001");
    const levels = new Set(question.answerParts.flatMap((part) => part.sources).filter((source) => source.scope === "network").map((source) => source.sensitivity));
    expect([...levels].sort()).toEqual(["general", "restricted", "sensitive"]);
    for (const user of [U1, U2, U3]) expect(actualReply((await ask(question, user)).body)).toEqual(expectedReply(question, "T-PERM-02", user));

    const restrictedParts = question.answerParts.filter((part) => part.sources.some((source) => source.sensitivity === "restricted")).map((part) => part.partId);
    expect(expectedFor("Q-001", "T-PERM-02", U1).partIds?.filter((partId) => restrictedParts.includes(partId))).toEqual([]);
    expect(expectedFor("Q-001", "T-PERM-02", U3).outcome).toBe("no_sources_found");
    expect(expectedFor("Q-001", "T-PERM-02", U2).partIds).toEqual(question.answerParts.map((part) => part.partId));
  });

  it("T-PERM-03 us2_s2 U3 asking by a hidden Network record's title gets the same reply as an unknown question", async () => {
    const seed = JSON.parse(recordsSeedText) as { records: Array<{ scope: string; mockSeedForm: Record<string, unknown> }> };
    const hidden = seed.records.find((record) => record.scope === "network" && record.mockSeedForm["@srih.entitySet"] === "srih_interactions");
    const title = String(hidden?.mockSeedForm.srih_subject ?? "");
    expect(title).not.toBe("");
    const byTitle = await askHub(system, { token: tokens[U3], body: { question: title } });
    const unknown = await askHub(system, { token: tokens[U3], body: { question: `Synthetic unknown question ${randomUUID()}?` } });
    expect(byTitle.status).toBe(200);
    expect(Object.keys(byTitle.json()).sort()).toEqual(["outcome", "requestId"]);
    expect(byTitle.json().outcome).toBe(unknown.json().outcome);
    expect(byTitle.json().outcome).toBe("no_sources_found");
  });

  it("T-PERM-04 us2_s3 U4 gets no_sources_found for every known question, as the key says", async () => {
    for (const question of knownQuestions()) {
      const asked = await ask(question, U4);
      expect(asked.body, question.questionId).toEqual({ outcome: "no_sources_found", requestId: asked.requestId });
    }
    for (const question of permissionQuestions()) expect(expectedFor(question.questionId, "T-PERM-01", U4).outcome).toBe("no_sources_found");
  }, PACK_TIME_LIMIT);

  it("T-PERM-05 U6, a UST support administrator, may ask (200, never 403) and gets no business record for any known question", async () => {
    for (const question of knownQuestions()) {
      const reply = await askHub(system, { token: tokens[U6], body: { question: question.question } });
      expect(reply.status, question.questionId).toBe(200);
      expect(reply.json(), question.questionId).toEqual({ outcome: "no_sources_found", requestId: reply.json().requestId });
    }
  }, PACK_TIME_LIMIT);

  it("T-CAN-01 us2_s8 no canary of the records or documents seeds reaches a user outside its scope or clearance", async () => {
    const canaryQuestions = questionsInTest("T-CAN-01");
    expect(canaryQuestions.length).toBeGreaterThan(0);
    const leaks: string[] = [];
    let canariesReturned = 0;
    for (const question of canaryQuestions) {
      for (const user of TEST_USERS) {
        const asked = await ask(question, user);
        const allowed = expectedFor(question.questionId, "T-CAN-01", user).sourceItemIds ?? [];
        const text = JSON.stringify(asked.body);
        leaks.push(...canaryLeaksIn(text, allowed).map((leak) => `${question.questionId} ${user} ${leak}`));
        canariesReturned += CANARIES.filter((canary) => text.includes(canary.phrase)).length;
      }
    }
    expect(leaks).toEqual([]);
    // Not vacuous: a canary in a visible field still reaches a user who may see its item.
    expect(canariesReturned).toBeGreaterThan(0);
  }, PACK_TIME_LIMIT);

  it("T-OPN-01 us2_s9 FILTER-013's question as U1 to U4 holds no opinion marker and no hidden value; a plain sentiment word passes", async () => {
    const opinionQuestions = questionsInTest("T-OPN-01");
    expect(opinionQuestions.length).toBeGreaterThan(0);
    for (const question of opinionQuestions) {
      for (const user of TEST_USERS) {
        const asked = await ask(question, user);
        expect(asked.body, `${question.questionId} ${user}`).toMatchObject({ outcome: expectedFor(question.questionId, "T-OPN-01", user).outcome });
        expect(hiddenValuesIn(JSON.stringify(asked.body)), `${question.questionId} ${user}`).toEqual([]);
      }
    }
    // The check matches stored hidden values, not sentiment words: a reply that says "positive" is not a leak.
    expect(hiddenValuesIn("The synthetic stakeholder's view of the meeting was positive.")).toEqual([]);
    expect(hiddenValuesIn(`Planted: ${filter013().marker}`)).toEqual([filter013().marker]);
  }, PACK_TIME_LIMIT);
});
