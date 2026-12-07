// CR-F016-10 (pr feedback 4, B2): what a caller gets for the longest agreed answer, through the started system. The
// full six-week answer comes back with all its sources, and the AI query log names every one of them: the access log
// holds 100 ids to an entry, so one question over that writes linked parts. Synthetic data only.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CITATION_MAX_COUNT } from "../../connectors/assistant/port";
import { aiQueryEntries, answerProblems, askHub } from "../helpers/assistant-ask";
import { actualReply, assistantSeedQuestions, expectedFor, expectedReply, U1, U2, U3, U4 } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;
const sixWeek = () => assistantSeedQuestions().find((question) => question.questionKind === "six-week")!;
const sourceCountFor = (user: string) => expectedFor(sixWeek().questionId, "T-SEED-04", user).sourceItemIds?.length ?? 0;

describe("CR-F016-10 the six-week answer through the hub", () => {
  let system: StartedSystem;

  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("gives the user who sees the most every source, and logs every one in linked parts", async () => {
    const user = [U1, U2, U3, U4].sort((left, right) => sourceCountFor(right) - sourceCountFor(left))[0];
    // Over 100, or this test would prove nothing about the old limit of 50 or about the log's linked parts.
    expect(sourceCountFor(user)).toBeGreaterThan(100);
    const requestId = randomUUID();
    const reply = await askHub(system, { token: await system.tokenFor(user), body: { question: sixWeek().question }, requestId });

    expect(reply.status).toBe(200);
    const body = reply.json();
    expect(answerProblems(body)).toEqual([]);
    expect(actualReply(body)).toEqual(expectedReply(sixWeek(), "T-SEED-04", user));
    const sources = body.sources as Array<{ recordId: string }>;
    expect(sources.length).toBeLessThanOrEqual(CITATION_MAX_COUNT);

    const parts = aiQueryEntries(system).filter((row) => row.srih_requestid === requestId);
    expect(parts).toHaveLength(Math.ceil(sources.length / 100));
    const loggedIds = parts.flatMap((part) => String(part.srih_recordids).split("\n"));
    expect(loggedIds.sort()).toEqual(sources.map((source) => source.recordId).sort());
  }, START_TIME_LIMIT);
});
