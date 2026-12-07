// T024 T-MOV-01 (US2; FR-005, FS-ACC-03, Story 2 scenario 10): after a mover leaves Network, the assistant gives that
// user no Network part. The started system does not run F-009's directory pick-up, so the move is applied where F-009's
// mover lands for the records store: the records mock's access for U1 (ASSUMPTION in implementation-notes.md §5). The
// assistant mock still answers from its seed, which knows nothing of the move; the hub's source check, reading every
// cited record as U1, is what keeps the Network part from U1 (FR-004, FR-005).
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { askHub } from "../helpers/assistant-ask";
import { assistantSeedQuestions, expectedFor, U1 } from "../helpers/assistant-key";
import { startSystem, type StartedSystem } from "../helpers/started-system";

const START_TIME_LIMIT = 300_000;

describe("T-MOV-01 a mover out of Network gets no Network part from the assistant", () => {
  let system: StartedSystem;
  let token: string;

  beforeAll(async () => {
    system = await startSystem({ write: () => undefined });
    token = await system.tokenFor(U1);
  }, START_TIME_LIMIT);
  afterAll(async () => { await system?.stop(); });

  it("T-MOV-01 us2_s10 before the move U1 is answered from Network; after it, no reply holds a Network source or part", async () => {
    // A permission question the key answers for U1 from Network sources only.
    const question = assistantSeedQuestions().find((candidate) => candidate.permissionPack
      && expectedFor(candidate.questionId, "T-PERM-01", U1).outcome === "answered"
      && candidate.answerParts.every((part) => part.sources.every((source) => source.scope === "network" && source.backend === "SYS-006")));
    if (!question) throw new Error("The seed has no permission question answered for U1 from Network records alone.");
    const networkRecordIds = question.answerParts.flatMap((part) => part.sources.map((source) => String(source.recordId)));
    const networkTexts = question.answerParts.map((part) => part.text);

    const before = (await askHub(system, { token, body: { question: question.question }, requestId: randomUUID() })).json();
    expect(before.outcome).toBe("answered");

    try {
      system.records.changeUserAccess(U1, { scopes: ["retail-facing"] });
      const reply = await askHub(system, { token, body: { question: question.question }, requestId: randomUUID() });
      expect(reply.status).toBe(200);
      const text = JSON.stringify(reply.json());
      expect(networkRecordIds.filter((id) => text.includes(id))).toEqual([]);
      expect(networkTexts.filter((partText) => text.includes(partText))).toEqual([]);
      expect(reply.json().outcome).not.toBe("answered");
    } finally {
      system.records.reset();
    }
  });
});
