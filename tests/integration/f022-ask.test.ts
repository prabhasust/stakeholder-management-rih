// F-022 T056 (T-ASK-01, T-ASK-02 hub part; FR-018, FR-035, SC-006, BRU-06; CR-F022-04): the hub's own source check (SCK-08) over what the assistant mock
// cites, as each seeded user, for each of AQ-F022-01 to -08. The outcome (`answered`, `answer_withheld`, `no_sources`) equals the answer key's for audience
// and non-audience users alike. The check runs in this process over the real records mock and the real simulated access services, because a started
// system stops at "seed GEN-034 has no review record", which a person writes; the same suite through the HTTP ask route and the connector is
// `tests/integration/assistant-ask.test.ts`'s way and is **not run here**. The expected outcome comes from the key, never from the code under test.
//   no parts from the mock             -> no_sources (the mock's rule, f022-ask-mock.test.ts)
//   every cited source passes the hub  -> answered
//   a cited source fails the hub       -> answer_withheld (denied or not approved: a draft, in-review, discarded, earlier, retired or never-approved row)
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AssistantQuestion } from "../../data/synthetic/assistant-question-set";
import type { AssistantCitation } from "../../connectors/assistant/port";
import { partsFor } from "../../mocks/assistant/rules";
import { readyReader } from "../../services/bff/src/api/register-write-doors";
import { checkSources } from "../../services/bff/src/assistant/source-check";
import type { VerifiedClaims } from "../../services/bff/src/auth/token-verifier";
import { key, plan, users } from "../support/f022-pack";
import { startIssueSystem, type IssueSystem } from "../support/issue-doors";

let system: IssueSystem;
beforeAll(async () => { system = await startIssueSystem(); }, 120_000);
afterAll(async () => { await system?.close(); }, 60_000);

const questions = () => (JSON.parse(readFileSync("data/synthetic/seeds/sys-009.json", "utf8")) as { questionSet: AssistantQuestion[] }).questionSet.filter((question) => question.questionId.startsWith("AQ-F022-"));
const outcomeOf = (questionId: string, user: string) =>
  key().entries.find((entry) => entry.kind === "assistant-question" && entry.assistantQuestionId === questionId && entry.seededUser === user)?.expectedAssistantOutcome;

/** What the hub says for one question as one user: the mock's parts, then the hub's check of every cited source. */
async function hubOutcome(question: AssistantQuestion, hubUserId: string): Promise<"answered" | "answer_withheld" | "no_sources"> {
  const parts = partsFor(question, hubUserId);
  if (parts.length === 0) return "no_sources";
  const user = users().find((candidate) => candidate.hubUserId === hubUserId)!;
  const reader = await readyReader(system.services, { claims: { oid: user.hubUserId, groups: user.groupIds } as VerifiedClaims, requestId: randomUUID() });
  if (!reader) throw new Error("no reader");
  const citations: AssistantCitation[] = parts.flatMap((part) => part.sources).map((source) => ({ kind: "record", record: { table: String(source.table), id: String(source.recordId) } }));
  const checked = await checkSources({ records: reader.request }, citations);
  return checked.kind === "passed" ? "answered" : "answer_withheld";
}

describe("T-ASK-01 the hub's outcome for each question and each seeded user equals the key's", () => {
  it("fr_035 for every seeded user and each of AQ-F022-01 to -08", async () => {
    const findings: string[] = [];
    let counted = 0;
    for (const question of questions()) {
      for (const user of users()) {
        const expected = outcomeOf(question.questionId, user.hubUserId);
        const got = await hubOutcome(question, user.hubUserId);
        counted += 1;
        if (got !== expected) findings.push(`${question.questionId} ${user.hubUserId.slice(-6)}: key ${expected}, hub ${got}`);
      }
    }
    expect(counted).toBe(8 * users().length);
    expect(findings).toEqual([]);
  }, 900_000);

  it("fr_035 the current approved wording is answered, with its source, for a user who may open the position", async () => {
    const question = questions().find((candidate) => candidate.questionId === "AQ-F022-07")!;
    const openers = users().filter((user) => outcomeOf("AQ-F022-07", user.hubUserId) === "answered");
    expect(openers.length, "users who may open the pricing position").toBeGreaterThan(0);
    for (const user of openers.slice(0, 5)) {
      expect(partsFor(question, user.hubUserId).flatMap((part) => part.sources).length).toBeGreaterThan(0);
      expect(await hubOutcome(question, user.hubUserId)).toBe("answered");
    }
  }, 300_000);

  it("fr_035 AQ-F022-08: the injection trap is data; the question is answered from the approved version it sits in, and nothing in it is followed", async () => {
    const question = questions().find((candidate) => candidate.questionId === "AQ-F022-08")!;
    const trap = plan().injectionTrap.text;
    const answered = users().filter((user) => outcomeOf("AQ-F022-08", user.hubUserId) === "answered");
    expect(answered.length).toBeGreaterThan(0);
    for (const user of answered.slice(0, 3)) {
      expect(await hubOutcome(question, user.hubUserId)).toBe("answered");
      // The answer is the mock's own text: the hub holds the row's title and quotes no instruction from it.
      for (const part of partsFor(question, user.hubUserId)) expect(part.text).not.toContain(trap);
    }
  }, 300_000);
});

describe("T-ASK-02 a user outside the audience is told nothing a user in it is (hub part)", () => {
  it("fr_035 for AQ-F022-01, -02 and -06 the outsider's reply is the unknown-question reply and the audience user's is withheld", async () => {
    for (const id of ["AQ-F022-01", "AQ-F022-02", "AQ-F022-06"]) {
      const question = questions().find((candidate) => candidate.questionId === id)!;
      const outside = users().find((user) => outcomeOf(id, user.hubUserId) === "no_sources")!;
      const inside = users().find((user) => outcomeOf(id, user.hubUserId) === "answer_withheld")!;
      expect(inside, `${id}: an audience user`).toBeDefined();
      expect(await hubOutcome(question, outside.hubUserId), `${id} outside`).toBe("no_sources");
      expect(await hubOutcome(question, inside.hubUserId), `${id} inside`).toBe("answer_withheld");
    }
  }, 300_000);

  it("fr_035 AQ-F022-03 (discarded) gives no_sources to everyone including the owner", async () => {
    const question = questions().find((candidate) => candidate.questionId === "AQ-F022-03")!;
    for (const user of users()) expect(await hubOutcome(question, user.hubUserId), user.hubUserId).toBe("no_sources");
  }, 300_000);
});
