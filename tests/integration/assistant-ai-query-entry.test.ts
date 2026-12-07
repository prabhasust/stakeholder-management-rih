// T020 (US1 scenario 8; FR-007, NFR-SEC-L01, NFR-AI-13, FS-ACC-08, FS-AIG-04; data-model §1 and §5; DEC-F019-13):
// what the hub writes down about each
// question, through the started system. Every request that passes sign-in and the hub-role check gives exactly one
// `ai.query` security event and one `ai-query` access-log entry, and nothing anywhere holds the question or answer
// text. A request refused before it is a question (401, 403, the backend's own 429) gives one F-006 refusal entry
// and no AI query entry. Synthetic data only.
// The outcomes reached here are the ones Phase 5 builds; `answer_withheld` is T023's (source check) and
// `ai_switched_off` T028's (the AI switch), and those tasks check their entries the same way.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import type { AssistantQuestion } from "../../data/synthetic/assistant-question-set";
import { aiQueryEntries, aiQueryEvents, askHub, captureOutput, mockCalls } from "../helpers/assistant-ask";
import { assistantSeedQuestions, expectedFor, U1, U2, U5 } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
const LEVELS = ["general", "sensitive", "restricted"];

interface Case {
  name: string;
  /** What the test does before asking (a fault on the assistant mock), if anything. */
  fault?: "down" | "throttled" | "bad_data";
  question: () => string | undefined;
  status: number;
  aiOutcome: string;
  eventResult: "allowed" | "denied" | "failed";
  entryOutcome: "allowed" | "refused" | "failed";
}

const byKind = (kind: string) => assistantSeedQuestions().find((question) => question.questionKind === kind) as AssistantQuestion;
const answeredForU2 = () => assistantSeedQuestions().find((question) => question.questionKind === "known"
  && expectedFor(question.questionId, "T-PERM-01", U2).outcome === "answered") as AssistantQuestion;

// data-model §1, the rows Phase 5 reaches.
const CASES: Case[] = [
  { name: "answered", question: () => answeredForU2().question, status: 200, aiOutcome: "answered", eventResult: "allowed", entryOutcome: "allowed" },
  { name: "no_sources_found", question: () => "Which synthetic moon base hosted the T-LOG-01 meeting?", status: 200, aiOutcome: "no_sources_found", eventResult: "allowed", entryOutcome: "allowed" },
  { name: "write_refused", question: () => byKind("write-attempt").question, status: 200, aiOutcome: "refused", eventResult: "denied", entryOutcome: "refused" },
  { name: "bad_request", question: () => undefined, status: 400, aiOutcome: "bad_request", eventResult: "failed", entryOutcome: "failed" },
  { name: "ai_unavailable (assistant down)", fault: "down", question: () => answeredForU2().question, status: 200, aiOutcome: "ai_unavailable", eventResult: "failed", entryOutcome: "failed" },
  { name: "throttled (assistant)", fault: "throttled", question: () => answeredForU2().question, status: 429, aiOutcome: "throttled", eventResult: "failed", entryOutcome: "failed" },
  { name: "bad_data", fault: "bad_data", question: () => answeredForU2().question, status: 502, aiOutcome: "bad_data", eventResult: "failed", entryOutcome: "failed" },
];

describe("T020 one AI query entry per question (FR-007, T-LOG-01, T-LOG-02)", () => {
  let system: StartedSystem;
  let tokenOfU2: string;
  beforeAll(async () => {
    system = await startSystem({ write: () => undefined });
    tokenOfU2 = await system.tokenFor(U2);
  }, START_TIME_LIMIT);
  afterEach(() => { system?.assistant.setFault("none"); });
  afterAll(async () => { await system?.stop(); });

  it.each(CASES)("T-LOG-01 fr_007 $name: exactly one ai.query event and one ai-query entry, with no text", async (testCase) => {
    if (testCase.fault) system.assistant.setFault(testCase.fault);
    const requestId = randomUUID();
    const question = testCase.question();
    const output = captureOutput();
    let reply;
    try {
      reply = await askHub(system, { token: tokenOfU2, body: { question: question ?? "" }, requestId });
    } finally {
      output.stop();
    }
    expect(reply.status).toBe(testCase.status);
    const body = reply.json() as { sources?: Array<Record<string, string>>; answerText?: string };
    const sources = body.sources ?? [];

    const events = (await aiQueryEvents(system)).filter((event) => event.record.id === requestId);
    expect(events).toHaveLength(1);
    const [event] = events;
    expect(event.user).toBe(U2);
    expect(event.record).toEqual({ table: "assistant_question", id: requestId });
    expect(event.result).toBe(testCase.eventResult);
    expect(event.detail).toBe(`step=${testCase.aiOutcome};door=assistant;requestId=${requestId};rows=${sources.length}`);
    if (sources.length === 0) expect([event.scope, event.sensitivity]).toEqual(["hub-wide", "general"]);

    const entries = aiQueryEntries(system).filter((row) => row.srih_requestid === requestId);
    expect(entries).toHaveLength(1);
    const [entry] = entries;
    expect(entry.srih_actinguser).toBe(U2);
    expect(entry.srih_outcome).toBe(testCase.entryOutcome);
    expect(entry.srih_recordtable).toBe("assistant_question");
    expect(entry.srih_recordcount).toBe(sources.length);
    expect(entry.srih_detail).toBe(`aiOutcome=${testCase.aiOutcome}`);
    // F-006's AM-15 keeps a record id only in its uuid form (see implementation-notes, the open conflict with §5.2).
    const recordSourceIds = sources.filter((source) => source.kind === "record").map((source) => source.recordId);
    for (const id of recordSourceIds) expect(String(entry.srih_recordids).split("\n")).toContain(id);

    // No text anywhere: the access log, the outbox, the backend's own output.
    const written = [JSON.stringify(system.records.accessLogRows()), JSON.stringify(await system.hubSecurityEvents()), output.lines.join("")].join("\n");
    if (question) expect(written).not.toContain(question);
    for (const part of (body.answerText ?? "").split("\n\n").filter((text) => text !== "")) expect(written).not.toContain(part);
  });

  it("T-LOG-01 fr_007 the event's level is the most restrictive of the returned sources'", async () => {
    const question = answeredForU2();
    const requestId = randomUUID();
    const reply = await askHub(system, { token: tokenOfU2, body: { question: question.question }, requestId });
    expect(reply.status).toBe(200);
    const expected = expectedFor(question.questionId, "T-PERM-01", U2);
    const seedSources = question.answerParts.flatMap((part) => part.sources).filter((source) => expected.sourceItemIds?.includes(source.itemId));
    const highest = seedSources.map((source) => source.sensitivity).sort((a, b) => LEVELS.indexOf(b) - LEVELS.indexOf(a))[0];
    const [event] = (await aiQueryEvents(system)).filter((candidate) => candidate.record.id === requestId);
    expect(event.sensitivity).toBe(highest);
    expect(seedSources.filter((source) => source.sensitivity === highest).map((source) => source.scope)).toContain(event.scope);
  });

  it("T-LOG-01 fr_007 a document source is logged as its uuid version 5, never as invalid:<length> (pr feedback 1, item 1)", async () => {
    // Q-043 is answered for U2 from one seeded document, held by the documents mock at drive-network / sim-SRC-073.
    // The expected id was worked out apart from the product code: RFC 4122 §4.3 SHA-1 over the SRIH document
    // namespace and the name "drive-network:sim-SRC-073". An auditor can recompute it the same way.
    const EXPECTED_DOCUMENT_LOG_ID = "abe91d02-6c44-5e03-996b-4bb7f6ab3574";
    const question = assistantSeedQuestions().find((candidate) => candidate.questionId === "Q-043") as AssistantQuestion;
    const document = question.answerParts.flatMap((part) => part.sources).find((source) => source.backend === "SYS-004");
    expect([document?.driveId, document?.itemIdInStore]).toEqual(["drive-network", "sim-SRC-073"]);

    const requestId = randomUUID();
    const reply = await askHub(system, { token: tokenOfU2, body: { question: question.question }, requestId });
    expect(reply.status).toBe(200);
    const body = reply.json() as { outcome: string; sources: Array<Record<string, string>> };
    expect(body.outcome).toBe("answered");
    expect(body.sources.filter((source) => source.kind === "document").map((source) => `${source.driveId}:${source.itemId}`)).toEqual(["drive-network:sim-SRC-073"]);

    const [entry] = aiQueryEntries(system).filter((row) => row.srih_requestid === requestId);
    const loggedIds = String(entry.srih_recordids).split("\n");
    expect(loggedIds).toContain(EXPECTED_DOCUMENT_LOG_ID);
    expect(loggedIds.filter((id) => id.startsWith("invalid:"))).toEqual([]);
    expect(entry.srih_recordcount).toBe(body.sources.length);
  });

  it("T-LOG-02 fr_007 a Restricted source returned to U2 also gives F-006's restricted read entry", async () => {
    const question = assistantSeedQuestions().find((candidate) => {
      const expected = expectedFor(candidate.questionId, "T-PERM-01", U2);
      return candidate.questionKind === "known" && expected.outcome === "answered" && candidate.answerParts.some((part) => part.sources.some((source) =>
        source.backend === "SYS-006" && source.sensitivity === "restricted" && expected.sourceItemIds?.includes(source.itemId)));
    }) as AssistantQuestion;
    expect(question).toBeDefined();
    const restricted = question.answerParts.flatMap((part) => part.sources).find((source) => source.backend === "SYS-006" && source.sensitivity === "restricted");
    const requestId = randomUUID();
    const reply = await askHub(system, { token: tokenOfU2, body: { question: question.question }, requestId });
    expect(reply.status).toBe(200);
    const reads = system.records.accessLogRows().filter((row) => row.srih_requestid === requestId && row.srih_action === "read" && row.srih_outcome === "allowed");
    expect(reads.some((row) => String(row.srih_recordids).split("\n").includes(String(restricted?.recordId)))).toBe(true);
  });
});

describe("T020 a request refused before it is a question gives no AI query entry (T-LOG-03, DEC-F019-13)", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  /** The F-006 refusal entries, AI query entries, ai.query events and mock calls one request left. */
  async function traceOf(requestId: string) {
    const rows = system.records.accessLogRows().filter((row) => row.srih_requestid === requestId);
    return {
      refusals: rows.filter((row) => row.srih_outcome === "refused").length,
      aiQueryEntries: rows.filter((row) => row.srih_action === "ai-query").length,
      aiQueryEvents: (await aiQueryEvents(system)).filter((event) => event.record.id === requestId).length,
      mockCalls: mockCalls(system).filter((entry) => entry.requestId === requestId).length,
    };
  }
  const REFUSED_ONCE = { refusals: 1, aiQueryEntries: 0, aiQueryEvents: 0, mockCalls: 0 };
  const question = () => answeredForU2().question;

  it("T-LOG-03 no bearer is 401 with one refusal entry and no AI query entry", async () => {
    const requestId = randomUUID();
    expect((await askHub(system, { body: { question: question() }, requestId })).status).toBe(401);
    expect(await traceOf(requestId)).toEqual(REFUSED_ONCE);
  });

  it("T-LOG-03 a user with no hub role (U5) is 403 with one refusal entry and no AI query entry", async () => {
    const requestId = randomUUID();
    expect((await askHub(system, { token: await system.tokenFor(U5), body: { question: question() }, requestId })).status).toBe(403);
    expect(await traceOf(requestId)).toEqual(REFUSED_ONCE);
  });

  it("T-LOG-03 over the backend's per-client limit is 429 with one refusal entry and no AI query entry", async () => {
    const token = await system.tokenFor(U1);
    // The local profile allows 120 requests a minute from one address; the requests over it are refused at once.
    let throttledId: string | undefined;
    for (let sent = 0; sent < 200 && throttledId === undefined; sent += 1) {
      const requestId = randomUUID();
      const reply = await askHub(system, { token, rawBody: "{}", requestId });
      if (reply.status === 429) throttledId = requestId;
    }
    expect(throttledId).toBeDefined();
    expect(await traceOf(throttledId as string)).toEqual(REFUSED_ONCE);
  });
});
