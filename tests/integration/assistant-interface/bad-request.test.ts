// T021 (FR-030; FS-ASK-07; T-BAD-01): the interface takes exactly `{question}`, 1 to 2,000 characters after trimming.
// Anything else is a refused request: 400 `bad_request` with no input in the body, nothing sent to the assistant, one
// refusal entry and no AI query entry (data-model sections 1 and 2, IFC-08).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startInterfaceWorld, QUESTIONS_PATH, type InterfaceWorld } from "../../helpers/interface-backend";
import { interfaceContractProblems, requireCases } from "../../helpers/interface-key";

let hub: InterfaceWorld;
beforeAll(async () => { hub = await startInterfaceWorld(); }, 120_000);
afterAll(async () => { await hub?.close(); });

// A marker no real message holds, so a body that repeats the input is found by a plain search.
const MARKER = "ZZ-ECHO-PROBE-7391";

interface BadCase { name: string; body?: unknown; rawBody?: string; field: string[] }
const BAD_CASES: BadCase[] = [
  { name: "an empty question", body: { question: "" }, field: ["question"] },
  { name: "a question of only spaces", body: { question: "   " }, field: ["question"] },
  { name: "a question of 2,001 characters", body: { question: `${MARKER}${"a".repeat(2001 - MARKER.length)}` }, field: ["question"] },
  { name: "a body that is not JSON", rawBody: `{ not json ${MARKER}`, field: ["body", "question"] },
  { name: "no question", body: {}, field: ["body", "question"] },
  { name: "a question that is not text", body: { question: 7 }, field: ["body", "question"] },
  { name: "an undeclared property: page", body: { question: "Synthetic question?", page: MARKER }, field: ["body"] },
  { name: "an undeclared property: file", body: { question: "Synthetic question?", file: MARKER }, field: ["body"] },
  { name: "an undeclared property: userName", body: { question: "Synthetic question?", userName: MARKER }, field: ["body"] },
  { name: "an undeclared property: assistantId", body: { question: "Synthetic question?", assistantId: MARKER }, field: ["body"] },
];

describe("T-BAD-01 a body that is not exactly {question}", () => {
  it.each(BAD_CASES)("$name is 400 with no input in the body and nothing sent", async (badCase) => {
    const callsBefore = hub.assistantCalls().length;
    const aiEntriesBefore = hub.aiQueryRows().length;
    const reply = await hub.call("POST", QUESTIONS_PATH, { token: hub.tokenFor("executiveBothScopes"), body: badCase.body, rawBody: badCase.rawBody });
    expect(reply.status).toBe(400);
    const problem = reply.json();
    expect(interfaceContractProblems("Problem", problem)).toEqual([]);
    expect(problem.type).toBe("urn:srih:problem:bad_request");
    expect(badCase.field).toContain(problem.field);
    expect(JSON.stringify(problem)).not.toContain(MARKER);
    expect(JSON.stringify(problem)).not.toContain("Synthetic question");
    expect(hub.assistantCalls().length).toBe(callsBefore);
    expect(hub.aiQueryRows().length, "a refused request writes no AI query entry").toBe(aiEntriesBefore);
  });

  it("writes one refusal entry for a bad body, and the question text is in no entry", async () => {
    const requestId = randomUUID();
    const before = hub.accessLogRows().length;
    await hub.call("POST", QUESTIONS_PATH, { token: hub.tokenFor("executiveBothScopes"), body: { question: "", page: MARKER }, requestId });
    const rows = hub.accessLogRows();
    expect(rows.length - before).toBe(1);
    expect(JSON.stringify(rows)).not.toContain(MARKER);
    expect(rows.filter((row) => row.srih_requestid === requestId)).toHaveLength(1);
  });

  it("accepts a question of 1 character, of 2,000 characters, and of 2,000 with spaces around it", async () => {
    const accepted = ["?", "a".repeat(2000), `  ${"a".repeat(2000)}  `];
    for (const question of accepted) {
      const reply = await hub.ask("executiveBothScopes", question);
      expect(reply.status, `${question.length} characters`).toBe(200);
      expect(interfaceContractProblems("InterfaceReply", reply.json())).toEqual([]);
    }
    requireCases(accepted.length, "T-BAD-01 accepted");
  });
});
