// F-020 T068 (FR-018, FR-030, NFR-001; TS T-RID-01, T-LOG-08): what AI capture writes to the BFF log. Written before T069.
// - Every proposal request writes its request id and the call's correlation id to the BFF log, for both doors.
// - The correlation id reaches F-006's access log for a refusal (the item of another user).
// - No line, and no AI query entry, holds source text, a proposal value, a name or a note: a canary sweep over a full run.
// The first group needs only the line builders. The second starts the local system (simulated mode) and reads its real log.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { followUpLine, proposalCallLine, proposalEntryLine } from "../../services/bff/src/capture/ai/capture-diagnostics";
import {
  aiUsers, itemOwnedBy, openAndRequest, openItem, prepareAiCapture, queryEntriesOf, requestProposal, startAiCaptureSystem,
  START_LIMIT, valuesOf,
} from "../helpers/ai-capture-door";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";

const REQUEST_ID = "1f0f0000-0000-4000-8000-0000000000a1";
const CORRELATION_ID = "1f0f0000-0000-4000-8000-0000000000b2";
const CANARY = "Canary Ministerial Briefing Note";

describe("the line builders", () => {
  it("holds the request id, the correlation id and the outcome for an assistant request", () => {
    expect(JSON.parse(proposalEntryLine({ requestId: REQUEST_ID, correlationId: CORRELATION_ID }, "proposed")))
      .toEqual({ source: "capture-proposal", requestId: REQUEST_ID, correlationId: CORRELATION_ID, outcome: "proposed" });
  });

  it("holds the correlation id and the result for every call of the door", () => {
    expect(JSON.parse(proposalCallLine(CORRELATION_ID, "not_found"))).toEqual({ source: "capture-proposal-door", correlationId: CORRELATION_ID, result: "not_found" });
  });

  it("holds counts only for a follow-up run, with stillWaiting and refused", () => {
    const run = { state: "ran", finished: 2, stillWaiting: 1, refused: 3 };
    expect(JSON.parse(followUpLine(CORRELATION_ID, run))).toEqual({ source: "capture-follow-ups", correlationId: CORRELATION_ID, ...run });
  });

  it("writes an id that is not a plain identifier as `invalid`, so no free text gets in", () => {
    const lines = [
      proposalEntryLine({ requestId: CANARY, correlationId: CANARY }, "proposed"),
      proposalCallLine(`${CANARY} with spaces`, "ok"),
      followUpLine(CANARY, { state: "ran", finished: 0, stillWaiting: 0, refused: 0 }),
    ];
    for (const line of lines) {
      expect(line).not.toContain("Canary");
      expect(line).toContain('"invalid"');
    }
  });
});

describe("the started system", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startAiCaptureSystem(); }, START_LIMIT);
  afterAll(async () => { await system?.stop(); }, 60_000);
  beforeEach(async () => { await prepareAiCapture(system); }, 120_000);

  const { U1, U2 } = aiUsers();
  const CASE = "CAP-C37";

  /** Every line the BFF wrote to standard output while `work` ran, parsed when it is JSON. */
  async function logLinesOf(work: () => Promise<unknown>): Promise<Array<Record<string, unknown>>> {
    const written: string[] = [];
    const spy = vi.spyOn(process.stdout, "write").mockImplementation((chunk: string | Uint8Array) => { written.push(String(chunk)); return true; });
    try {
      await work();
    } finally {
      spy.mockRestore();
    }
    return written.flatMap((chunk) => chunk.split("\n")).flatMap((line) => {
      try { return [JSON.parse(line) as Record<string, unknown>]; } catch { return []; }
    });
  }

  it("t_rid_01 a request writes its request id and the correlation id, and the entry holds the same request id", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const token = await system.tokenFor(U1);
    const correlationId = randomUUID();
    expect((await openItem(system, token, itemId)).status).toBe(200);
    let reply: Awaited<ReturnType<typeof requestProposal>> | undefined;
    const lines = await logLinesOf(async () => { reply = await requestProposal(system, token, itemId, { requestId: correlationId }); });
    expect(reply?.status, reply?.text).toBe(200);

    const proposed = lines.filter((line) => line.source === "capture-proposal" && line.outcome === "proposed");
    expect(proposed).toHaveLength(1);
    expect(proposed[0].correlationId).toBe(correlationId);
    const entries = queryEntriesOf(system, itemId);
    expect(entries).toHaveLength(1);
    expect(entries[0].srih_requestid, "the access log entry carries the proposal's request id").toBe(proposed[0].requestId);
    expect(lines.filter((line) => line.source === "capture-proposal-door")).toEqual([{ source: "capture-proposal-door", correlationId, result: "shown" }]);
  }, 120_000);

  it("t_rid_01 a refusal (a user without the capture right) reaches the access log with the correlation id", async () => {
    // F-006 logs a refusal of the right; an item of another user is a plain 404 that is not logged (F-018's rule), so it is not used here.
    const executive = seededUsers().find((user) => user.roles.length === 1 && user.roles[0] === "executive")!;
    const itemId = itemOwnedBy(CASE, U1);
    const token = await system.tokenFor(executive.hubUserId);
    const correlationId = randomUUID();
    let reply: Awaited<ReturnType<typeof requestProposal>> | undefined;
    const lines = await logLinesOf(async () => { reply = await requestProposal(system, token, itemId, { requestId: correlationId }); });
    expect(reply?.status).toBe(403);
    expect(system.records.accessLogRows().filter((row) => row.srih_requestid === correlationId), "F-006's access log holds the correlation id").not.toEqual([]);
    expect(lines.filter((line) => line.source === "capture-proposal"), "no assistant request was made").toEqual([]);
  }, 120_000);

  it("t_rid_01 the item of another user is a 404 and the door line names it with the correlation id", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const token = await system.tokenFor(U2);
    const correlationId = randomUUID();
    let reply: Awaited<ReturnType<typeof requestProposal>> | undefined;
    const lines = await logLinesOf(async () => { reply = await requestProposal(system, token, itemId, { requestId: correlationId }); });
    expect(reply?.status).toBe(404);
    expect(lines.filter((line) => line.source === "capture-proposal-door")).toEqual([{ source: "capture-proposal-door", correlationId, result: "not_found" }]);
  }, 120_000);

  it("t_log_08 no log line, access log row or AI query entry holds source text, a value, a name or a note", async () => {
    const itemId = itemOwnedBy(CASE, U1);
    const correlationId = randomUUID();
    let reply: Awaited<ReturnType<typeof openAndRequest>> | undefined;
    const lines = await logLinesOf(async () => { reply = await openAndRequest(system, U1, itemId, { requestId: correlationId }); });
    expect(reply?.status).toBe(200);

    // What a leak would look like: the texts the proposal shows, and the words of the source that the key holds.
    const shown = valuesOf(reply!).flatMap((value) => JSON.stringify(value.value).split(/[^A-Za-z0-9@.' -]+/)).filter((word) => word.length >= 8);
    const secrets = [...new Set(shown)];
    expect(secrets.length, "the check has something to look for").toBeGreaterThan(0);

    const ours = lines.filter((line) => String(line.source).startsWith("capture-"));
    expect(ours.length).toBeGreaterThan(0);
    const logged = [JSON.stringify(ours), JSON.stringify(queryEntriesOf(system, itemId))].join("\n");
    for (const text of secrets) expect(logged, `"${text}" is in a log`).not.toContain(text);
  }, 120_000);

  it("t_log_08 the follow-up run writes one line with counts only", async () => {
    const token = await system.tokenFor(U1);
    const correlationId = randomUUID();
    const lines = await logLinesOf(() => callBackend(system, token, "POST", "/api/v1/capture/ai-follow-ups/runs", {
      requestId: correlationId, headers: { "idempotency-key": randomUUID() },
    }));
    const runs = lines.filter((line) => line.source === "capture-follow-ups");
    expect(runs).toEqual([{ source: "capture-follow-ups", correlationId, state: "ran", finished: 0, stillWaiting: 0, refused: 0 }]);
  }, 120_000);
});
